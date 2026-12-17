import { ConversionOutput } from "../converters/types";
import { SyncEngineResult, CurrentPriceRow, PriceHistoryRow, GoldPriceUpdatedEventPayload } from "./types";
import { TransactionManager } from "./TransactionManager";
import { EventDispatcher } from "./EventDispatcher";
import { Logger } from "../logs/Logger";
import { CacheManager } from "../cache/CacheManager";
import { KaratType, CountryCode } from "../types";

export class DatabaseSyncEngine {
  private static instance: DatabaseSyncEngine;

  // In-memory relational tables representation
  private currentPricesTable: Map<string, CurrentPriceRow> = new Map();
  private priceHistoryTable: PriceHistoryRow[] = [];
  private countriesTable: Map<CountryCode, { code: CountryCode; lastUpdatedIso: string }> = new Map();
  private goldTypesTable: Map<KaratType, { karat: KaratType; lastUpdatedIso: string }> = new Map();

  private transactionManager = TransactionManager.getInstance();
  private eventDispatcher = EventDispatcher.getInstance();
  private cacheManager = CacheManager.getInstance();
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): DatabaseSyncEngine {
    if (!DatabaseSyncEngine.instance) {
      DatabaseSyncEngine.instance = new DatabaseSyncEngine();
    }
    return DatabaseSyncEngine.instance;
  }

  /**
   * Main Database Synchronization Entry Point
   * Converts, validates, detects changes, wraps in transaction, updates history, refreshes caches, and dispatches events.
   */
  public async syncConvertedGoldPrices(
    countryCode: CountryCode,
    currency: string,
    sourceName: string,
    sourceUrl: string,
    convertedOutputs: ConversionOutput[]
  ): Promise<SyncEngineResult> {
    const startTime = Date.now();
    const code = countryCode.toUpperCase();
    this.logger.info("DatabaseSyncEngine", `[${code}] Sync process started for ${convertedOutputs.length} gold karat entries.`);

    // Step 1: Input Validation
    const validationError = this.validateInputs(code, currency, convertedOutputs);
    if (validationError) {
      this.logger.error("DatabaseSyncEngine", `[${code}] Validation failed: ${validationError}`);
      return {
        status: "VALIDATION_FAILED",
        countryCode: code,
        updatedRowsCount: 0,
        insertedHistoryCount: 0,
        executionTimeMs: Date.now() - startTime,
        message: validationError,
        error: validationError,
      };
    }

    // Step 2: Compare with current database records
    const changedEntries: Array<{ output: ConversionOutput; existingRow?: CurrentPriceRow }> = [];
    let skippedCount = 0;

    for (const output of convertedOutputs) {
      const key = `${code}_${output.karat}`;
      const existing = this.currentPricesTable.get(key);

      if (existing && !this.hasRowChanged(existing, output)) {
        skippedCount++;
      } else {
        changedEntries.push({ output, existingRow: existing });
      }
    }

    // If NO entries have changed, stop immediately
    if (changedEntries.length === 0) {
      const execTime = Date.now() - startTime;
      this.logger.info(
        "DatabaseSyncEngine",
        `[${code}] Sync Completed: No price changes detected (${skippedCount} rows skipped). DB transaction bypassed in ${execTime}ms.`
      );
      return {
        status: "NO_CHANGES",
        countryCode: code,
        updatedRowsCount: 0,
        insertedHistoryCount: 0,
        executionTimeMs: execTime,
        message: "Every price value is identical to current database records. No database update required.",
      };
    }

    // Step 3: Begin Atomic Database Transaction
    const txResult = await this.transactionManager.executeInTransaction(async (tx) => {
      const nowIso = new Date().toISOString();
      const newHistoryRecords: PriceHistoryRow[] = [];
      let rowsUpdated = 0;

      for (const { output, existingRow } of changedEntries) {
        const key = `${code}_${output.karat}`;
        const u = output.convertedUnits;
        const currentVersion = existingRow ? existingRow.version + 1 : 1;

        // 3a. Construct updated CurrentPrices row
        const updatedRow: CurrentPriceRow = {
          id: key,
          countryCode: code,
          currency: currency.toUpperCase(),
          karat: output.karat,
          pricePerGram: u.pricePerGram,
          pricePerVhori: u.pricePerVhori,
          pricePerAna: u.pricePerAna,
          pricePerRoti: u.pricePerRoti,
          pricePerOunce: u.pricePerOunce,
          pricePerTola: u.pricePerTola,
          pricePerTenGram: u.pricePerTenGram,
          sourceName,
          sourceUrl,
          updatedAtIso: nowIso,
          version: currentVersion,
        };

        // Write to CurrentPrices table
        this.currentPricesTable.set(key, updatedRow);
        rowsUpdated++;

        // 3b. Construct PriceHistory record
        const oldGram = existingRow ? existingRow.pricePerGram : 0;
        const diffAmount = Math.round((u.pricePerGram - oldGram) * 100) / 100;
        const pctChange = oldGram > 0 ? Math.round(((u.pricePerGram - oldGram) / oldGram) * 10000) / 100 : 0;

        const historyRow: PriceHistoryRow = {
          id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          countryCode: code,
          currency: currency.toUpperCase(),
          karat: output.karat,
          oldPricePerGram: oldGram,
          newPricePerGram: u.pricePerGram,
          oldPricePerVhori: existingRow?.pricePerVhori,
          newPricePerVhori: u.pricePerVhori,
          oldPricePerAna: existingRow?.pricePerAna,
          newPricePerAna: u.pricePerAna,
          oldPricePerRoti: existingRow?.pricePerRoti,
          newPricePerRoti: u.pricePerRoti,
          differenceAmount: diffAmount,
          percentageChange: pctChange,
          updatedAtIso: nowIso,
          source: sourceName,
        };

        this.priceHistoryTable.unshift(historyRow);
        newHistoryRecords.push(historyRow);

        // 3c. Update GoldTypes metadata table
        this.goldTypesTable.set(output.karat, { karat: output.karat, lastUpdatedIso: nowIso });
      }

      // 3d. Update Countries metadata table
      this.countriesTable.set(code, { code, lastUpdatedIso: nowIso });

      return { rowsUpdated, newHistoryRecords, updatedAtIso: nowIso };
    });

    if (!txResult.committed || !txResult.result) {
      const execTime = Date.now() - startTime;
      const errMsg = txResult.error || "Database transaction execution error";
      this.logger.error("DatabaseSyncEngine", `[${code}] Sync Transaction Failed: ${errMsg}`);
      return {
        status: "TRANSACTION_FAILED",
        countryCode: code,
        updatedRowsCount: 0,
        insertedHistoryCount: 0,
        executionTimeMs: execTime,
        message: `Database sync transaction failed and rolled back cleanly. Error: ${errMsg}`,
        error: errMsg,
      };
    }

    const { rowsUpdated, newHistoryRecords, updatedAtIso } = txResult.result;

    // Step 4: Refresh Caches (Homepage, Country Page, Calculator, API)
    this.refreshAllCaches(code);

    // Step 5: Dispatch GoldPriceUpdated Event
    const eventPayload: GoldPriceUpdatedEventPayload = {
      eventId: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      countryCode: code,
      currency: currency.toUpperCase(),
      sourceName,
      updatedKaratsCount: rowsUpdated,
      updatedAtIso,
      diffs: newHistoryRecords.map((h) => ({
        karat: h.karat,
        oldPricePerGram: h.oldPricePerGram,
        newPricePerGram: h.newPricePerGram,
        differenceAmount: h.differenceAmount,
        percentageChange: h.percentageChange,
      })),
    };

    await this.eventDispatcher.dispatchGoldPriceUpdated(eventPayload);

    const executionTimeMs = Date.now() - startTime;
    this.logger.info(
      "DatabaseSyncEngine",
      `[${code}] Sync Completed Successfully: ${rowsUpdated} CurrentPrices updated, ${newHistoryRecords.length} PriceHistory records inserted in ${executionTimeMs}ms.`
    );

    return {
      status: "SUCCESS",
      countryCode: code,
      updatedRowsCount: rowsUpdated,
      insertedHistoryCount: newHistoryRecords.length,
      executionTimeMs,
      message: `Successfully synchronized ${rowsUpdated} gold prices into CurrentPrices and PriceHistory tables.`,
      updatedAtIso,
    };
  }

  /**
   * Compare Rule: Compare Country, Gold Type, Currency, Price Per Gram, Price Per Vhori, Price Per Ana, Price Per Roti
   */
  private hasRowChanged(existing: CurrentPriceRow, newOutput: ConversionOutput): boolean {
    const u = newOutput.convertedUnits;

    if (existing.currency !== newOutput.currency.toUpperCase()) return true;
    if (existing.pricePerGram !== u.pricePerGram) return true;
    if (existing.pricePerVhori !== u.pricePerVhori) return true;
    if (existing.pricePerAna !== u.pricePerAna) return true;
    if (existing.pricePerRoti !== u.pricePerRoti) return true;
    if (existing.pricePerOunce !== u.pricePerOunce) return true;

    return false;
  }

  /**
   * Validate all input values strictly before proceeding with database transaction.
   */
  private validateInputs(countryCode: CountryCode, currency: string, outputs: ConversionOutput[]): string | null {
    if (!countryCode || countryCode.trim() === "") return "Country code is missing or empty";
    if (!currency || currency.trim() === "") return "Currency code is missing or empty";
    if (!outputs || !Array.isArray(outputs) || outputs.length === 0) return "Converted outputs array is empty";

    for (const item of outputs) {
      if (!item || !item.convertedUnits) return "Malformed conversion output entry detected";
      const u = item.convertedUnits;

      if (typeof u.pricePerGram !== "number" || isNaN(u.pricePerGram) || !isFinite(u.pricePerGram) || u.pricePerGram <= 0) {
        return `Invalid pricePerGram for ${item.karat}: ${u.pricePerGram}`;
      }

      if (u.pricePerVhori !== undefined && (isNaN(u.pricePerVhori) || u.pricePerVhori <= 0)) {
        return `Invalid pricePerVhori for ${item.karat}: ${u.pricePerVhori}`;
      }

      if (u.pricePerAna !== undefined && (isNaN(u.pricePerAna) || u.pricePerAna <= 0)) {
        return `Invalid pricePerAna for ${item.karat}: ${u.pricePerAna}`;
      }

      if (u.pricePerRoti !== undefined && (isNaN(u.pricePerRoti) || u.pricePerRoti <= 0)) {
        return `Invalid pricePerRoti for ${item.karat}: ${u.pricePerRoti}`;
      }
    }

    return null; // Valid
  }

  /**
   * Refresh all system caches after database commit: Homepage, Country Page, Calculator, API caches.
   */
  private refreshAllCaches(countryCode: CountryCode): void {
    this.cacheManager.invalidate(countryCode);
    this.logger.info("DatabaseSyncEngine", `[${countryCode}] Refreshed Homepage Cache, Country Page Cache, Calculator Cache, and API Cache.`);
  }

  // Repository Accessors
  public getCurrentPricesByCountry(countryCode: CountryCode): CurrentPriceRow[] {
    const code = countryCode.toUpperCase();
    return Array.from(this.currentPricesTable.values()).filter((r) => r.countryCode === code);
  }

  public getPriceHistory(countryCode?: CountryCode, limit: number = 50): PriceHistoryRow[] {
    let list = this.priceHistoryTable;
    if (countryCode && countryCode !== "ALL") {
      list = list.filter((r) => r.countryCode === countryCode.toUpperCase());
    }
    return list.slice(0, limit);
  }
}
