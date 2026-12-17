import {
  CountryGoldData,
  NormalizedGoldRate,
  GlobalPriceHistoryRecord,
  GlobalSyncLog,
  CountryProviderStatus,
  KaratType,
  ProviderFetchResult,
} from "./types";
import { UnitConverter } from "./converter";
import { ProviderRegistry } from "./registry";

export class GlobalGoldRepository {
  private database: Map<string, CountryGoldData> = new Map();
  private history: GlobalPriceHistoryRecord[] = [];
  private logs: GlobalSyncLog[] = [];
  private statuses: Map<string, CountryProviderStatus> = new Map();

  constructor() {
    this.seedInitialDatabase();
  }

  private seedInitialDatabase(): void {
    const registry = ProviderRegistry.getInstance();
    const providers = registry.getAllProviders();

    for (const p of providers) {
      const nowIso = new Date().toISOString();
      this.statuses.set(p.countryCode, {
        countryCode: p.countryCode,
        countryNameEn: p.countryNameEn,
        sourceName: p.sourceName,
        sourceStatus: "ONLINE",
        statusCode: 200,
        lastCheckIso: nowIso,
        lastSuccessIso: nowIso,
        consecutiveFailures: 0,
      });
    }

    this.addLog("GLOBAL", "INFO", "Global Gold Repository initialized successfully.");
  }

  /**
   * Add structured log.
   */
  public addLog(
    countryCode: string,
    level: "INFO" | "SUCCESS" | "WARN" | "ERROR",
    message: string,
    details?: Record<string, any>
  ): void {
    const entry: GlobalSyncLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      countryCode: countryCode.toUpperCase(),
      timestampIso: new Date().toISOString(),
      level,
      message,
      details,
    };
    this.logs.unshift(entry);
    if (this.logs.length > 1000) {
      this.logs = this.logs.slice(0, 1000);
    }
  }

  /**
   * Get latest country data for a specific country.
   */
  public getCountryData(countryCode: string): CountryGoldData | undefined {
    return this.database.get(countryCode.toUpperCase());
  }

  /**
   * Get all latest country data records.
   */
  public getAllCountriesData(): Record<string, CountryGoldData> {
    const obj: Record<string, CountryGoldData> = {};
    for (const [code, data] of this.database.entries()) {
      obj[code] = data;
    }
    return obj;
  }

  /**
   * Get provider statuses.
   */
  public getStatuses(): CountryProviderStatus[] {
    return Array.from(this.statuses.values());
  }

  /**
   * Update provider status.
   */
  public updateStatus(code: string, patch: Partial<CountryProviderStatus>): void {
    const existing = this.statuses.get(code.toUpperCase());
    if (existing) {
      this.statuses.set(code.toUpperCase(), { ...existing, ...patch });
    }
  }

  /**
   * Get sync logs.
   */
  public getLogs(limit: number = 50, countryFilter?: string): GlobalSyncLog[] {
    if (countryFilter && countryFilter !== "ALL") {
      return this.logs.filter((l) => l.countryCode === countryFilter.toUpperCase()).slice(0, limit);
    }
    return this.logs.slice(0, limit);
  }

  /**
   * Get global price history.
   */
  public getHistory(countryFilter?: string): GlobalPriceHistoryRecord[] {
    if (countryFilter && countryFilter !== "ALL") {
      return this.history.filter((h) => h.countryCode === countryFilter.toUpperCase());
    }
    return this.history;
  }

  /**
   * Upsert provider fetch result into database with change detection and history generation.
   */
  public saveProviderResult(fetchResult: ProviderFetchResult): { changed: boolean; version: number } {
    const registry = ProviderRegistry.getInstance();
    const provider = registry.getProvider(fetchResult.countryCode);
    if (!provider || !fetchResult.rates) {
      return { changed: false, version: 0 };
    }

    const code = fetchResult.countryCode.toUpperCase();
    const existingData = this.database.get(code);
    const nowIso = new Date().toISOString();

    let hasChanged = false;
    const oldGramPrices: Record<KaratType, number> = {} as any;
    const newGramPrices: Record<KaratType, number> = {} as any;
    const differences: Record<KaratType, number> = {} as any;
    const percentageChanges: Record<KaratType, number> = {} as any;

    const karats: KaratType[] = provider.countryCode === "BD" 
      ? ["22k", "21k", "18k", "sanatan", "silver"]
      : ["24k", "22k", "21k", "18k", "sanatan", "14k", "10k", "silver"];

    for (const k of karats) {
      const newGram = fetchResult.rates[k] || 0;
      const oldGram = existingData?.rates[k]?.pricePerGram || 0;

      oldGramPrices[k] = oldGram;
      newGramPrices[k] = newGram;
      differences[k] = newGram - oldGram;

      const pct = oldGram > 0 ? Number((((newGram - oldGram) / oldGram) * 100).toFixed(2)) : 0;
      percentageChanges[k] = pct;

      if (existingData && Math.abs(newGram - oldGram) > 0) {
        hasChanged = true;
      }
    }

    if (existingData && !hasChanged) {
      // Rates are identical to current database state -> No write needed
      this.database.set(code, {
        ...existingData,
        lastCheckedIso: nowIso,
      });
      return { changed: false, version: existingData.version };
    }

    // New price or initial write
    const newVersion = (existingData?.version || 0) + 1;
    const ratesMap: Record<KaratType, NormalizedGoldRate> = {} as any;

    for (const k of karats) {
      const gramPrice = fetchResult.rates[k] || 0;
      const units = UnitConverter.calculateAllUnitsFromGram(gramPrice);
      const diff = differences[k];
      const pct = percentageChanges[k];

      ratesMap[k] = {
        ...units,
        karat: k,
        purityNameLocal: k === "24k" ? "২৪ ক্যারেট" : k === "22k" ? "২২ ক্যারেট" : k === "21k" ? "২১ ক্যারেট" : k === "18k" ? "১৮ ক্যারেট" : k === "sanatan" ? "সনাতন" : k.toUpperCase(),
        purityNameEn: `${k.toUpperCase()} Gold`,
        currency: provider.currency,
        changeAmount: Math.abs(diff),
        changePercentage: Math.abs(pct),
        isUp: diff >= 0,
        updateTimeFormatted: "আজ লাইভ (অফিসিয়াল)",
      };
    }

    const newCountryData: CountryGoldData = {
      countryCode: code,
      countryNameEn: provider.countryNameEn,
      countryNameBn: provider.countryNameBn,
      currency: provider.currency,
      currencySymbol: provider.currencySymbol,
      flagUrl: `https://flagcdn.com/w40/${code.toLowerCase()}.png`,
      sourceName: provider.sourceName,
      sourceUrl: provider.sourceUrl,
      publishedTimeIso: fetchResult.publishedTimeIso || nowIso,
      detectedTimeIso: nowIso,
      lastCheckedIso: nowIso,
      version: newVersion,
      rates: ratesMap,
    };

    this.database.set(code, newCountryData);

    // Record price history if changed from a previous version
    if (existingData) {
      const historyRecord: GlobalPriceHistoryRecord = {
        id: `hist-${code}-${Date.now()}`,
        countryCode: code,
        timestampIso: nowIso,
        dateFormatted: new Date().toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" }),
        version: newVersion,
        oldPricesPerGram: oldGramPrices,
        newPricesPerGram: newGramPrices,
        differencesPerGram: differences,
        percentageChanges,
      };
      this.history.unshift(historyRecord);
    }

    this.addLog(code, "SUCCESS", `Updated gold rates for ${provider?.countryNameEn || code} (v${newVersion})`, {
      version: newVersion,
      hasChanged,
    });

    return { changed: true, version: newVersion };
  }

  /**
   * Save manual override rates for a country directly.
   */
  public saveManualRates(countryCode: string, gramRates: Partial<Record<KaratType, number>>, customSource?: string): { changed: boolean; version: number } {
    const registry = ProviderRegistry.getInstance();
    const provider = registry.getProvider(countryCode);
    const code = countryCode.toUpperCase();
    const existingData = this.database.get(code);

    const mergedRates: Record<KaratType, number> = {
      "24k": gramRates["24k"] ?? existingData?.rates["24k"]?.pricePerGram ?? 20000,
      "22k": gramRates["22k"] ?? existingData?.rates["22k"]?.pricePerGram ?? 18000,
      "21k": gramRates["21k"] ?? existingData?.rates["21k"]?.pricePerGram ?? 17000,
      "18k": gramRates["18k"] ?? existingData?.rates["18k"]?.pricePerGram ?? 14500,
      "sanatan": gramRates["sanatan"] ?? existingData?.rates["sanatan"]?.pricePerGram ?? 12000,
      "14k": gramRates["14k"] ?? existingData?.rates["14k"]?.pricePerGram ?? 11000,
      "10k": gramRates["10k"] ?? existingData?.rates["10k"]?.pricePerGram ?? 8000,
      "silver": gramRates["silver"] ?? existingData?.rates["silver"]?.pricePerGram ?? 300,
    };

    const fetchResult: ProviderFetchResult = {
      success: true,
      countryCode: code,
      rates: mergedRates,
      sourceName: customSource || (provider ? `${provider.sourceName} (ম্যানুয়াল এডিট)` : "ম্যানুয়াল এডমিন আপডেট"),
      sourceUrl: provider?.sourceUrl || "https://goldmonitor.org",
      publishedTimeIso: new Date().toISOString(),
      statusCode: 200,
    };

    return this.saveProviderResult(fetchResult);
  }
}
