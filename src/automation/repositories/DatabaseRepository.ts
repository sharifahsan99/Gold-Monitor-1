import { NormalizedGoldPrice, CountryCode, KaratType } from "../types";
import { Logger } from "../logs/Logger";
import { CacheManager } from "../cache/CacheManager";

export class DatabaseRepository {
  private static instance: DatabaseRepository;
  private dbStore: Map<CountryCode, NormalizedGoldPrice> = new Map();
  private logger = Logger.getInstance();
  private cacheManager = CacheManager.getInstance();

  private constructor() {}

  public static getInstance(): DatabaseRepository {
    if (!DatabaseRepository.instance) {
      DatabaseRepository.instance = new DatabaseRepository();
    }
    return DatabaseRepository.instance;
  }

  public getByCountry(countryCode: CountryCode): NormalizedGoldPrice | null {
    return this.dbStore.get(countryCode.toUpperCase()) || null;
  }

  public getAll(): Record<CountryCode, NormalizedGoldPrice> {
    const res: Record<CountryCode, NormalizedGoldPrice> = {};
    for (const [code, price] of this.dbStore.entries()) {
      res[code] = price;
    }
    return res;
  }

  /**
   * Compares existing store price with new normalized price.
   * Returns true if any rate actually changed.
   */
  public hasChanged(newPrice: NormalizedGoldPrice): boolean {
    const existing = this.getByCountry(newPrice.countryCode);
    if (!existing) return true;

    const karats: KaratType[] = ["24k", "22k", "21k", "18k", "sanatan", "silver"];
    for (const k of karats) {
      const oldVal = existing.rates[k]?.pricePerGram;
      const newVal = newPrice.rates[k]?.pricePerGram;
      if (oldVal !== newVal) {
        return true;
      }
    }
    return false;
  }

  /**
   * Saves normalized price data atomically if valid and changed.
   */
  public save(normalized: NormalizedGoldPrice): { updated: boolean; previous: NormalizedGoldPrice | null } {
    const code = normalized.countryCode.toUpperCase();
    const existing = this.getByCountry(code);

    if (existing && !this.hasChanged(normalized)) {
      this.logger.info("DatabaseRepository", `No price change detected for ${code}. Skipping DB update.`);
      return { updated: false, previous: existing };
    }

    const nextVersion = existing ? existing.version + 1 : 1;
    const recordToSave: NormalizedGoldPrice = {
      ...normalized,
      version: nextVersion,
      updatedTimeIso: new Date().toISOString(),
    };

    this.dbStore.set(code, recordToSave);
    this.cacheManager.set(code, recordToSave);

    this.logger.info("DatabaseRepository", `Updated DB record for ${code} (v${nextVersion}). Cache refreshed.`);
    return { updated: true, previous: existing };
  }
}
