import { GoldKaratKey, BajusRateItem } from "./types";

export class BajusValidator {
  // Sanity threshold boundaries for gold price per gram in BDT
  private static readonly MIN_GRAM_PRICE_BDT = 5000;
  private static readonly MAX_GRAM_PRICE_BDT = 100000;

  // Sanity threshold boundaries for silver price per gram in BDT
  private static readonly MIN_SILVER_GRAM_PRICE_BDT = 50;
  private static readonly MAX_SILVER_GRAM_PRICE_BDT = 2000;

  /**
   * Validate individual rate item values.
   */
  public static isValidRate(key: GoldKaratKey, pricePerGram: number): boolean {
    if (typeof pricePerGram !== "number" || isNaN(pricePerGram) || !isFinite(pricePerGram)) {
      return false;
    }

    if (key === "silver") {
      return (
        pricePerGram >= this.MIN_SILVER_GRAM_PRICE_BDT &&
        pricePerGram <= this.MAX_SILVER_GRAM_PRICE_BDT
      );
    }

    return (
      pricePerGram >= this.MIN_GRAM_PRICE_BDT &&
      pricePerGram <= this.MAX_GRAM_PRICE_BDT
    );
  }

  /**
   * Validate entire parsed dataset before accepting into database.
   */
  public static validateParsedRates(
    rates: Partial<Record<GoldKaratKey, number>>
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    const requiredKeys: GoldKaratKey[] = ["22k", "21k", "18k", "sanatan", "silver"];

    for (const key of requiredKeys) {
      const val = rates[key];
      if (val === undefined || val === null) {
        errors.push(`Missing required rate category: ${key}`);
      } else if (!this.isValidRate(key, val)) {
        errors.push(`Out of range rate for category ${key}: ${val} BDT/gram`);
      }
    }

    // Purity ratio sanity check (22k > 21k > 18k > sanatan)
    if (rates["24k"] && rates["22k"] && rates["24k"]! <= rates["22k"]!) {
      errors.push("Anomalous hierarchy: 24K price is not strictly greater than 22K price.");
    }
    if (rates["22k"] && rates["21k"] && rates["22k"]! <= rates["21k"]!) {
      errors.push("Anomalous hierarchy: 22K price is not strictly greater than 21K price.");
    }
    if (rates["21k"] && rates["18k"] && rates["21k"]! <= rates["18k"]!) {
      errors.push("Anomalous hierarchy: 21K price is not strictly greater than 18K price.");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
