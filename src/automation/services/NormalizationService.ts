import { GoldPriceResult, NormalizedGoldPrice, KaratType, ConvertedUnitPrices } from "../types";
import { ConversionService } from "./ConversionService";

export class NormalizationService {
  private static instance: NormalizationService;
  private conversionService = ConversionService.getInstance();

  private constructor() {}

  public static getInstance(): NormalizationService {
    if (!NormalizationService.instance) {
      NormalizationService.instance = new NormalizationService();
    }
    return NormalizationService.instance;
  }

  /**
   * Transforms raw fetch result into normalized structure with complete unit conversions.
   */
  public normalize(result: GoldPriceResult, currentVersion: number = 1): NormalizedGoldPrice {
    const raw = result.rawData!;
    const rates: Record<KaratType, ConvertedUnitPrices> = {} as Record<KaratType, ConvertedUnitPrices>;

    const allKarats: KaratType[] = ["24k", "22k", "21k", "18k", "14k", "10k", "sanatan", "silver"];

    for (const karat of allKarats) {
      const rawVal = raw.prices[karat];
      if (rawVal && rawVal > 0) {
        if (raw.unit === "vhori") {
          rates[karat] = this.conversionService.calculateUnitPricesFromVhori(rawVal);
        } else if (raw.unit === "ounce") {
          rates[karat] = this.conversionService.calculateUnitPricesFromOunce(rawVal);
        } else {
          rates[karat] = this.conversionService.calculateUnitPricesFromGram(rawVal);
        }
      } else {
        // Compute standard proportional value relative to 24k or 22k if available
        const base24 = raw.prices["24k"] || (raw.prices["22k"] ? raw.prices["22k"] * (24 / 22) : 100);
        const ratioMap: Record<KaratType, number> = {
          "24k": 1,
          "22k": 22 / 24,
          "21k": 21 / 24,
          "18k": 18 / 24,
          "14k": 14 / 24,
          "10k": 10 / 24,
          "sanatan": 0.61,
          "silver": 0.012,
        };

        const estimatedGram = base24 * ratioMap[karat];
        rates[karat] = this.conversionService.calculateUnitPricesFromGram(estimatedGram);
      }
    }

    const nowIso = new Date().toISOString();

    return {
      countryCode: result.countryCode.toUpperCase(),
      currency: raw.currency.toUpperCase(),
      sourceName: result.sourceName,
      sourceUrl: result.sourceUrl,
      rates,
      publishedTimeIso: raw.timestampIso || nowIso,
      detectedTimeIso: result.fetchedAtIso,
      updatedTimeIso: nowIso,
      version: currentVersion,
    };
  }
}
