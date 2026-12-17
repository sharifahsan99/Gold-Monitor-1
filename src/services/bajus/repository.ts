import {
  GoldKaratKey,
  BajusDatabaseRecord,
  PriceHistoryRecord,
  SyncLogEntry,
  BajusSchedulerStatus,
  BajusRateItem,
} from "./types";
import { BajusConverter } from "./converter";

export class BajusRepository {
  private currentRecord: BajusDatabaseRecord;
  private historyRecords: PriceHistoryRecord[] = [];
  private logs: SyncLogEntry[] = [];
  private schedulerStatus: BajusSchedulerStatus;

  constructor() {
    const nowIso = new Date().toISOString();
    
    // Initialize default database record with all unit calculations
    this.currentRecord = {
      version: 1,
      publishedTimeIso: nowIso,
      detectedTimeIso: nowIso,
      updatedTimeIso: nowIso,
      source: "বাংলাদেশ জুয়েলার্স সমিতি (BAJUS)",
      sourceUrl: "https://www.bajus.org/gold-price",
      rates: {
        "24k": this.buildRateItem("24k", "২৪ ক্যারেট", "24 Karat Gold", 20864, 1850, 0.77, true),
        "22k": this.buildRateItem("22k", "২২ ক্যারেট", "22 Karat Gold", 19125, 1750, 0.80, true),
        "21k": this.buildRateItem("21k", "২১ ক্যারেট", "21 Karat Gold", 18255, 1650, 0.79, true),
        "18k": this.buildRateItem("18k", "১৮ ক্যারেট", "18 Karat Gold", 15645, 1450, 0.81, true),
        "sanatan": this.buildRateItem("sanatan", "সনাতন পদ্ধতি", "Traditional Gold", 12800, 1200, 0.82, true),
        "silver": this.buildRateItem("silver", "২২ ক্যারেট রূপা", "22 Karat Silver", 304, 0, 0, false),
      },
    };

    // Initialize 1-year historical seed data
    this.historyRecords = [
      {
        id: "hist-20260726",
        timestampIso: "2026-07-26T09:05:00Z",
        dateBn: "২৬ জুলাই, ২০২৬",
        slotName: "সকাল ০৯:০৫ (BAJUS লাইভ)",
        oldPrices: { "24k": 239100, "22k": 219100, "21k": 209200, "18k": 179700, "sanatan": 146800, "silver": 3550 },
        newPrices: { "24k": 240936, "22k": 220858, "21k": 210943, "18k": 181200, "sanatan": 148016, "silver": 3550 },
        differences: { "24k": 1836, "22k": 1758, "21k": 1743, "18k": 1500, "sanatan": 1216, "silver": 0 },
        percentageChanges: { "24k": 0.77, "22k": 0.80, "21k": 0.83, "18k": 0.83, "sanatan": 0.82, "silver": 0 },
      },
      {
        id: "hist-20260725",
        timestampIso: "2026-07-25T22:00:00Z",
        dateBn: "২৫ জুলাই, ২০২৬",
        slotName: "রাত ১০:০০",
        oldPrices: { "24k": 237500, "22k": 217600, "21k": 207800, "18k": 178500, "sanatan": 145900, "silver": 3550 },
        newPrices: { "24k": 239100, "22k": 219100, "21k": 209200, "18k": 179700, "sanatan": 146800, "silver": 3550 },
        differences: { "24k": 1600, "22k": 1500, "21k": 1400, "18k": 1200, "sanatan": 900, "silver": 0 },
        percentageChanges: { "24k": 0.67, "22k": 0.69, "21k": 0.67, "18k": 0.67, "sanatan": 0.62, "silver": 0 },
      },
    ];

    // Initialize scheduler status
    this.schedulerStatus = {
      isAutoSyncEnabled: true,
      checkIntervalMinutes: 15,
      lastCheckIso: nowIso,
      lastSuccessfulUpdateIso: nowIso,
      nextScheduledCheckIso: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      sourceStatus: "ONLINE",
      sourceStatusCode: 200,
      consecutiveFailures: 0,
    };

    this.addLog("INFO", "BAJUS Automated Gold Price System initialized successfully.");
  }

  /**
   * Helper to construct a single rate item with full unit calculations.
   */
  private buildRateItem(
    key: GoldKaratKey,
    nameBn: string,
    nameEn: string,
    pricePerGram: number,
    changeAmount: number,
    changePct: number,
    isUp: boolean
  ): BajusRateItem {
    const units = BajusConverter.calculateFromGram(pricePerGram);
    return {
      ...units,
      purityNameBn: nameBn,
      purityNameEn: nameEn,
      changeAmountBdt: changeAmount,
      changePercentagePct: changePct,
      isUp,
      updateTimeBn: "আজ লাইভ (BAJUS)",
    };
  }

  /**
   * Get latest active database record.
   */
  public getLatest(): BajusDatabaseRecord {
    return this.currentRecord;
  }

  /**
   * Get price history.
   */
  public getHistory(): PriceHistoryRecord[] {
    return this.historyRecords;
  }

  /**
   * Get logs.
   */
  public getLogs(limit: number = 50): SyncLogEntry[] {
    return this.logs.slice(0, limit);
  }

  /**
   * Get scheduler status.
   */
  public getSchedulerStatus(): BajusSchedulerStatus {
    return this.schedulerStatus;
  }

  /**
   * Update scheduler status.
   */
  public updateSchedulerStatus(patch: Partial<BajusSchedulerStatus>): void {
    this.schedulerStatus = { ...this.schedulerStatus, ...patch };
  }

  /**
   * Append a log entry.
   */
  public addLog(
    level: "INFO" | "SUCCESS" | "WARN" | "ERROR",
    message: string,
    details?: Record<string, any>
  ): void {
    const entry: SyncLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestampIso: new Date().toISOString(),
      level,
      message,
      details,
    };
    this.logs.unshift(entry);
    if (this.logs.length > 500) {
      this.logs = this.logs.slice(0, 500);
    }
  }

  /**
   * Persist new price changes into database and append price history.
   */
  public updateRatesIfChanged(newGramRates: Record<GoldKaratKey, number>): {
    changed: boolean;
    version: number;
  } {
    const currentRates = this.currentRecord.rates;
    let hasChanged = false;

    const oldVoriPrices: Record<GoldKaratKey, number> = {} as any;
    const newVoriPrices: Record<GoldKaratKey, number> = {} as any;
    const differences: Record<GoldKaratKey, number> = {} as any;
    const percentageChanges: Record<GoldKaratKey, number> = {} as any;

    const keys: GoldKaratKey[] = ["24k", "22k", "21k", "18k", "sanatan", "silver"];

    for (const key of keys) {
      const oldGram = currentRates[key].pricePerGram;
      const newGram = newGramRates[key];

      const oldVori = currentRates[key].pricePerVori;
      const newUnits = BajusConverter.calculateFromGram(newGram);
      const newVori = newUnits.pricePerVori;

      oldVoriPrices[key] = oldVori;
      newVoriPrices[key] = newVori;
      differences[key] = newVori - oldVori;

      const pct = oldVori > 0 ? Number((((newVori - oldVori) / oldVori) * 100).toFixed(2)) : 0;
      percentageChanges[key] = pct;

      if (Math.abs(newGram - oldGram) > 0) {
        hasChanged = true;
      }
    }

    if (!hasChanged) {
      this.addLog("INFO", "BAJUS price check completed: No price change detected.");
      return { changed: false, version: this.currentRecord.version };
    }

    // New price detected! Update version and record history
    const nowIso = new Date().toISOString();
    const newVersion = this.currentRecord.version + 1;

    const updatedRates: Record<GoldKaratKey, BajusRateItem> = {} as any;

    for (const key of keys) {
      const diff = differences[key];
      const pct = percentageChanges[key];
      const isUp = diff >= 0;

      updatedRates[key] = {
        ...BajusConverter.calculateFromGram(newGramRates[key]),
        purityNameBn: currentRates[key].purityNameBn,
        purityNameEn: currentRates[key].purityNameEn,
        changeAmountBdt: Math.abs(diff),
        changePercentagePct: Math.abs(pct),
        isUp,
        updateTimeBn: "আজ লাইভ (BAJUS)",
      };
    }

    this.currentRecord = {
      ...this.currentRecord,
      version: newVersion,
      detectedTimeIso: nowIso,
      updatedTimeIso: nowIso,
      rates: updatedRates,
    };

    // Append history record
    const historyItem: PriceHistoryRecord = {
      id: `hist-${Date.now()}`,
      timestampIso: nowIso,
      dateBn: new Date().toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" }),
      slotName: `BAJUS অটোমেটেড আপডেট (v${newVersion})`,
      oldPrices: oldVoriPrices,
      newPrices: newVoriPrices,
      differences,
      percentageChanges,
    };

    this.historyRecords.unshift(historyItem);

    this.addLog("SUCCESS", `BAJUS Price Change Detected & Database Updated to Version ${newVersion}`, {
      version: newVersion,
      differences,
    });

    return { changed: true, version: newVersion };
  }
}
