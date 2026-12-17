import { GlobalGoldService } from "../../../services/providers/service";
import { AdminAutomationService } from "../../../automation/services/AdminAutomationService";
import { DatabaseSyncEngine } from "../../../automation/sync/DatabaseSyncEngine";
import { normalizeCountryCode } from "../../common/middleware/validation";

export interface CountryInfo {
  code: string;
  name: string;
  slug: string;
  currency: string;
  currencySymbol: string;
  supportedUnits: string[];
  karatsAvailable: string[];
  primarySourceName: string;
  officialSourceUrl: string;
  flagEmoji: string;
}

export interface PriceNormalizationResult {
  country: string;
  countryCode: string;
  currency: string;
  spotPricePerOunceUsd: number;
  pricePerGram: number;
  pricePerOunce: number;
  karatRates: Record<string, { pricePerGram: number; pricePerOunce?: number }>;
  unitBreakdown?: Record<string, number>;
  publishedAt: string;
  detectedAt: string;
  sourceName: string;
  sourceUrl: string;
}

export class PublicApiService {
  private static instance: PublicApiService;
  private globalGoldService = GlobalGoldService.getInstance();
  private adminService = AdminAutomationService.getInstance();
  private syncEngine = DatabaseSyncEngine.getInstance();

  private constructor() {}

  public static getInstance(): PublicApiService {
    if (!PublicApiService.instance) {
      PublicApiService.instance = new PublicApiService();
    }
    return PublicApiService.instance;
  }

  /**
   * GET /api/v1/countries
   * Returns metadata for all supported countries.
   */
  public getCountries(): CountryInfo[] {
    return [
      {
        code: "BD",
        name: "Bangladesh",
        slug: "bangladesh",
        currency: "BDT",
        currencySymbol: "৳",
        supportedUnits: ["gram", "bhori", "ana", "roti", "ounce"],
        karatsAvailable: ["24k", "22k", "21k", "18k", "traditional"],
        primarySourceName: "BAJUS (Bangladesh Jewellers Association)",
        officialSourceUrl: "https://www.bajus.org",
        flagEmoji: "🇧🇩",
      },
      {
        code: "US",
        name: "United States",
        slug: "usa",
        currency: "USD",
        currencySymbol: "$",
        supportedUnits: ["gram", "ounce", "tola"],
        karatsAvailable: ["24k", "22k", "21k", "18k", "14k", "10k"],
        primarySourceName: "US Gold Spot Rate (XAU/USD)",
        officialSourceUrl: "https://www.goldprice.org/gold-price-usa.html",
        flagEmoji: "🇺🇸",
      },
      {
        code: "IN",
        name: "India",
        slug: "india",
        currency: "INR",
        currencySymbol: "₹",
        supportedUnits: ["gram", "10gram", "tola", "ounce"],
        karatsAvailable: ["24k", "22k", "20k", "18k", "14k"],
        primarySourceName: "IBJA (Indian Bullion Jewellers Association)",
        officialSourceUrl: "https://www.ibja.co",
        flagEmoji: "🇮🇳",
      },
      {
        code: "PK",
        name: "Pakistan",
        slug: "pakistan",
        currency: "PKR",
        currencySymbol: "Rs",
        supportedUnits: ["gram", "tola", "ounce"],
        karatsAvailable: ["24k", "22k", "21k", "18k"],
        primarySourceName: "APGJA (All Pakistan Gems and Jewellers Association)",
        officialSourceUrl: "https://www.forex.pk/gold-rates-pakistan.php",
        flagEmoji: "🇵🇰",
      },
      {
        code: "SA",
        name: "Saudi Arabia",
        slug: "saudi-arabia",
        currency: "SAR",
        currencySymbol: "SR",
        supportedUnits: ["gram", "ounce", "tola"],
        karatsAvailable: ["24k", "22k", "21k", "18k"],
        primarySourceName: "Saudi Gold & Bullion Market (SGBM)",
        officialSourceUrl: "https://saudi-arabia.gold-price-today.com",
        flagEmoji: "🇸🇦",
      },
    ];
  }

  /**
   * GET /api/v1/prices
   * Filters latest prices across all or specific country, currency, goldType
   */
  public getLatestPrices(filters: { country?: string; currency?: string; goldType?: string }): PriceNormalizationResult[] {
    const allData = this.globalGoldService.getAllCountriesData();
    const results: PriceNormalizationResult[] = [];

    const targetCode = filters.country ? normalizeCountryCode(filters.country) : null;

    for (const [code, item] of Object.entries(allData)) {
      if (targetCode && code.toUpperCase() !== targetCode) {
        continue;
      }

      if (filters.currency && item.currency.toUpperCase() !== filters.currency.toUpperCase()) {
        continue;
      }

      const ratesObj: Record<string, { pricePerGram: number; pricePerOunce?: number }> = {};
      const rawRates = item.rates || {};

      for (const [karat, rateDetail] of Object.entries(rawRates)) {
        if (filters.goldType && karat.toLowerCase() !== filters.goldType.toLowerCase()) {
          continue;
        }
        const detailAny = rateDetail as any;
        const gramPrice = typeof detailAny === "number" ? detailAny : (detailAny?.pricePerGram || 0);
        const ouncePrice = typeof detailAny === "object" && detailAny?.pricePerOunce ? detailAny.pricePerOunce : gramPrice * 31.1035;

        ratesObj[karat] = {
          pricePerGram: Math.round(gramPrice * 100) / 100,
          pricePerOunce: Math.round(ouncePrice * 100) / 100,
        };
      }

      if (Object.keys(ratesObj).length === 0) {
        continue;
      }

      const rate24k: any = rawRates["24k"];
      const base24kGram = rate24k ? (typeof rate24k === "number" ? rate24k : (rate24k.pricePerGram || 85)) : 85;
      const spotPerOunce = base24kGram * 31.1035;

      results.push({
        country: item.countryNameEn || code,
        countryCode: code.toUpperCase(),
        currency: item.currency,
        spotPricePerOunceUsd: Math.round(spotPerOunce * 100) / 100,
        pricePerGram: Math.round(base24kGram * 100) / 100,
        pricePerOunce: Math.round(spotPerOunce * 100) / 100,
        karatRates: ratesObj,
        publishedAt: item.publishedTimeIso || new Date().toISOString(),
        detectedAt: item.detectedTimeIso || new Date().toISOString(),
        sourceName: item.sourceName || `${item.countryNameEn || code} Gold Feed`,
        sourceUrl: item.sourceUrl || "https://www.goldprice.org",
      });
    }

    return results;
  }

  /**
   * GET /api/v1/prices/{country}
   */
  public getCountryPrices(countryInput: string, goldTypeFilter?: string): PriceNormalizationResult | null {
    const countryCode = normalizeCountryCode(countryInput);
    if (!countryCode) return null;

    const countryData = this.globalGoldService.getCountryData(countryCode);
    if (!countryData) return null;

    const rawRates = countryData.rates || {};
    const filteredRates: Record<string, { pricePerGram: number; pricePerOunce?: number }> = {};

    for (const [karat, rateDetail] of Object.entries(rawRates)) {
      if (goldTypeFilter && karat.toLowerCase() !== goldTypeFilter.toLowerCase()) {
        continue;
      }
      const detailAny = rateDetail as any;
      const gramPrice = typeof detailAny === "number" ? detailAny : (detailAny?.pricePerGram || 0);
      const ouncePrice = typeof detailAny === "object" && detailAny?.pricePerOunce ? detailAny.pricePerOunce : gramPrice * 31.1035;

      filteredRates[karat] = {
        pricePerGram: Math.round(gramPrice * 100) / 100,
        pricePerOunce: Math.round(ouncePrice * 100) / 100,
      };
    }

    const rate24k: any = rawRates["24k"];
    const base24k = rate24k ? (typeof rate24k === "number" ? rate24k : (rate24k.pricePerGram || 85)) : 85;
    const spotOunce = base24k * 31.1035;

    return {
      country: countryData.countryNameEn || countryCode,
      countryCode: countryCode.toUpperCase(),
      currency: countryData.currency,
      spotPricePerOunceUsd: Math.round(spotOunce * 100) / 100,
      pricePerGram: Math.round(base24k * 100) / 100,
      pricePerOunce: Math.round(spotOunce * 100) / 100,
      karatRates: filteredRates,
      publishedAt: countryData.publishedTimeIso || new Date().toISOString(),
      detectedAt: countryData.detectedTimeIso || new Date().toISOString(),
      sourceName: countryData.sourceName || `${countryData.countryNameEn} Gold Provider`,
      sourceUrl: countryData.sourceUrl || "https://www.goldprice.org",
    };
  }

  /**
   * GET /api/v1/history/{country}
   */
  public getHistory(
    countryInput: string,
    range: string = "30d",
    startDateStr?: string,
    endDateStr?: string,
    page: number = 1,
    limit: number = 20
  ) {
    const countryCode = normalizeCountryCode(countryInput);
    if (!countryCode) return null;

    const rawHistory = this.globalGoldService.getPriceHistory(countryCode);

    let now = Date.now();
    let cutoffTime = 0;

    if (range === "7d") {
      cutoffTime = now - 7 * 24 * 60 * 60 * 1000;
    } else if (range === "30d") {
      cutoffTime = now - 30 * 24 * 60 * 60 * 1000;
    } else if (range === "90d") {
      cutoffTime = now - 90 * 24 * 60 * 60 * 1000;
    } else if (range === "1y") {
      cutoffTime = now - 365 * 24 * 60 * 60 * 1000;
    } else if (range === "custom" && startDateStr && endDateStr) {
      cutoffTime = new Date(startDateStr).getTime();
      now = new Date(endDateStr).getTime() + 24 * 60 * 60 * 1000;
    }

    const filtered = rawHistory.filter((item) => {
      const itemTime = new Date(item.timestampIso).getTime();
      return itemTime >= cutoffTime && itemTime <= now;
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedItems = filtered.slice(startIndex, startIndex + limit);

    return {
      countryCode,
      range,
      items: paginatedItems,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  /**
   * GET /api/v1/calculator
   */
  public calculate(countryCode: string, goldType: string, weight: number, unit: string) {
    const countryData = this.globalGoldService.getCountryData(countryCode);
    const currency = countryData?.currency || "USD";
    const rawRates = countryData?.rates || {};

    let pricePerGram = 85;
    const foundRate: any = rawRates[goldType as keyof typeof rawRates];
    if (foundRate) {
      pricePerGram = typeof foundRate === "number" ? foundRate : (foundRate.pricePerGram || 85);
    }

    // Standard conversion ratios to grams
    let gramMultiplier = 1;
    const unitLower = unit.toLowerCase();

    if (unitLower === "bhori" || unitLower === "vhori" || unitLower === "tola") {
      gramMultiplier = 11.6638;
    } else if (unitLower === "ounce" || unitLower === "oz") {
      gramMultiplier = 31.1035;
    }

    const totalGrams = weight * gramMultiplier;
    const totalPriceLocal = totalGrams * pricePerGram;

    // Exchange reference conversions
    const usdRates: Record<string, number> = {
      USD: 1.0,
      BDT: 0.0084,
      INR: 0.012,
      PKR: 0.0036,
      SAR: 0.266,
    };

    const exchangeRateToUsd = usdRates[currency] || 1.0;
    const totalPriceUsd = totalPriceLocal * exchangeRateToUsd;

    return {
      countryCode,
      goldType,
      inputWeight: weight,
      inputUnit: unit,
      weightInGrams: Math.round(totalGrams * 10000) / 10000,
      pricePerGramLocal: Math.round(pricePerGram * 100) / 100,
      pricePerUnitLocal: Math.round((pricePerGram * gramMultiplier) * 100) / 100,
      totalPriceLocal: Math.round(totalPriceLocal * 100) / 100,
      totalPriceUsd: Math.round(totalPriceUsd * 100) / 100,
      currency,
      exchangeRateToUsd,
      calculatedAt: new Date().toISOString(),
    };
  }

  /**
   * GET /api/v1/status
   */
  public getSystemStatus() {
    const metrics = this.adminService.getDashboardMetrics();
    const isAuto = this.globalGoldService.isAutoUpdateEnabled();
    const intervalMin = this.globalGoldService.getIntervalMinutes();
    const nextCheckIso = this.globalGoldService.getNextCheckIso();

    return {
      systemStatus: metrics.onlineProviders > 0 ? "HEALTHY" : "DEGRADED",
      providerSummary: {
        totalProviders: metrics.totalProviders,
        onlineProviders: metrics.onlineProviders,
        offlineProviders: metrics.offlineProviders,
      },
      lastSyncTimestamp: metrics.lastGlobalUpdateIso,
      nextScheduledSyncIso: nextCheckIso,
      scheduler: {
        status: isAuto ? "RUNNING" : "STOPPED",
        intervalMinutes: intervalMin,
        runningJobsCount: metrics.runningJobs,
        failedJobsCount: metrics.failedJobs,
      },
      performance: {
        todaySuccessfulSyncs: metrics.todaySuccessfulSyncs,
        todayFailedSyncs: metrics.todayFailedSyncs,
      },
    };
  }

  /**
   * GET /api/v1/providers
   */
  public getProviders() {
    return this.adminService.getProviderDetails();
  }
}
