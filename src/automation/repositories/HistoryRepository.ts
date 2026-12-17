import { PriceDifferenceRecord, NormalizedGoldPrice, KaratType } from "../types";
import { Logger } from "../logs/Logger";

export class HistoryRepository {
  private static instance: HistoryRepository;
  private historyStore: PriceDifferenceRecord[] = [];
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): HistoryRepository {
    if (!HistoryRepository.instance) {
      HistoryRepository.instance = new HistoryRepository();
    }
    return HistoryRepository.instance;
  }

  /**
   * Log old vs new price diffs when an official change is detected.
   */
  public recordPriceDiffs(oldPrice: NormalizedGoldPrice | null, newPrice: NormalizedGoldPrice): PriceDifferenceRecord[] {
    const records: PriceDifferenceRecord[] = [];
    const timestampIso = new Date().toISOString();
    const karats: KaratType[] = ["24k", "22k", "21k", "18k", "sanatan", "silver"];

    for (const karat of karats) {
      const oldGram = oldPrice?.rates[karat]?.pricePerGram || 0;
      const newGram = newPrice.rates[karat]?.pricePerGram || 0;

      if (oldGram !== newGram) {
        const diff = Math.round((newGram - oldGram) * 100) / 100;
        const pct = oldGram > 0 ? Math.round(((newGram - oldGram) / oldGram) * 10000) / 100 : 0;

        const record: PriceDifferenceRecord = {
          countryCode: newPrice.countryCode,
          karat,
          oldPricePerGram: oldGram,
          newPricePerGram: newGram,
          difference: diff,
          percentageChange: pct,
          currency: newPrice.currency,
          timestampIso,
        };

        this.historyStore.unshift(record);
        records.push(record);
      }
    }

    if (records.length > 0) {
      this.logger.info("HistoryRepository", `Recorded ${records.length} historical price changes for ${newPrice.countryCode}`);
    }

    return records;
  }

  public getHistory(countryCode?: string, limit: number = 50): PriceDifferenceRecord[] {
    let list = this.historyStore;
    if (countryCode && countryCode !== "ALL") {
      list = list.filter((r) => r.countryCode.toUpperCase() === countryCode.toUpperCase());
    }
    return list.slice(0, limit);
  }
}
