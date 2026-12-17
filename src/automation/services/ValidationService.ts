import { GoldPriceResult, KaratType } from "../types";
import { Logger } from "../logs/Logger";

export class ValidationService {
  private static instance: ValidationService;
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): ValidationService {
    if (!ValidationService.instance) {
      ValidationService.instance = new ValidationService();
    }
    return ValidationService.instance;
  }

  /**
   * Validate fetched provider raw result to ensure safety before normalization or storage.
   */
  public validateRawResult(result: GoldPriceResult): { valid: boolean; reason?: string } {
    if (!result) {
      return { valid: false, reason: "Result object is null or undefined" };
    }

    if (!result.success) {
      return { valid: false, reason: result.errorMessage || "Fetch failed at provider source" };
    }

    if (!result.rawData || !result.rawData.prices) {
      return { valid: false, reason: "Raw price payload is missing or empty" };
    }

    const { prices, currency } = result.rawData;

    if (!currency || typeof currency !== "string" || currency.trim() === "") {
      return { valid: false, reason: "Currency identifier is missing or invalid" };
    }

    const priceKeys = Object.keys(prices) as KaratType[];
    if (priceKeys.length === 0) {
      return { valid: false, reason: "No price entries present in raw payload" };
    }

    for (const key of priceKeys) {
      const val = prices[key];
      if (val === undefined || val === null) {
        return { valid: false, reason: `Value for ${key} is missing` };
      }
      if (typeof val !== "number" || isNaN(val)) {
        return { valid: false, reason: `Value for ${key} is not a valid number` };
      }
      if (val <= 0 || !isFinite(val)) {
        return { valid: false, reason: `Value for ${key} must be a positive non-zero number (got ${val})` };
      }
    }

    return { valid: true };
  }

  /**
   * Sanitize text input to prevent malicious script injection or HTML pollution.
   */
  public sanitizeString(input: string): string {
    if (!input) return "";
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .trim();
  }
}
