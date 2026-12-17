import { NormalizedGoldPrice, CountryCode } from "../types";
import { Logger } from "../logs/Logger";

export class CacheManager {
  private static instance: CacheManager;
  private cacheStore: Map<CountryCode, { data: NormalizedGoldPrice; cachedAtMs: number }> = new Map();
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager();
    }
    return CacheManager.instance;
  }

  public set(countryCode: CountryCode, data: NormalizedGoldPrice): void {
    this.cacheStore.set(countryCode.toUpperCase(), {
      data,
      cachedAtMs: Date.now(),
    });
    this.logger.debug("CacheManager", `Cache updated for country ${countryCode.toUpperCase()}`);
  }

  public get(countryCode: CountryCode): NormalizedGoldPrice | null {
    const item = this.cacheStore.get(countryCode.toUpperCase());
    if (!item) return null;
    return item.data;
  }

  public getAll(): Record<CountryCode, NormalizedGoldPrice> {
    const result: Record<CountryCode, NormalizedGoldPrice> = {};
    for (const [code, item] of this.cacheStore.entries()) {
      result[code] = item.data;
    }
    return result;
  }

  public invalidate(countryCode: CountryCode): void {
    this.cacheStore.delete(countryCode.toUpperCase());
    this.logger.debug("CacheManager", `Cache invalidated for country ${countryCode.toUpperCase()}`);
  }

  public clearAll(): void {
    this.cacheStore.clear();
    this.logger.info("CacheManager", "All caches cleared successfully.");
  }

  public refreshAll(items: Record<CountryCode, NormalizedGoldPrice>): void {
    this.cacheStore.clear();
    for (const [code, priceData] of Object.entries(items)) {
      this.set(code, priceData);
    }
    this.logger.info("CacheManager", `Refreshed cache for ${Object.keys(items).length} countries`);
  }
}
