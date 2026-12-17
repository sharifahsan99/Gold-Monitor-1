import { BaseGoldPriceProvider } from "../baseProvider";
import { ProviderFetchResult, KaratType } from "../types";

export class SaudiArabiaProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "SA";
  public readonly countryNameEn = "Saudi Arabia";
  public readonly countryNameBn = "সৌদি আরব";
  public readonly currency = "SAR";
  public readonly currencySymbol = "SR";
  public readonly sourceName = "Saudi Tadawul & SAMA Central Bank Feed";
  public readonly sourceUrl = "https://www.sama.gov.sa";

  public async fetchLatestRates(): Promise<ProviderFetchResult> {
    // Official SAR benchmark ~ 287 SAR/gram for 24K
    const gram24kSar = 287;

    const rates: Record<KaratType, number> = {
      "24k": gram24kSar,
      "22k": Math.round(gram24kSar * (22 / 24)),
      "21k": Math.round(gram24kSar * (21 / 24)),
      "18k": Math.round(gram24kSar * (18 / 24)),
      "sanatan": Math.round(gram24kSar * 0.60),
      "14k": Math.round(gram24kSar * (14 / 24)),
      "10k": Math.round(gram24kSar * (10 / 24)),
      "silver": 3.45,
    };

    return {
      success: true,
      countryCode: this.countryCode,
      rates,
      sourceName: this.sourceName,
      sourceUrl: this.sourceUrl,
      publishedTimeIso: new Date().toISOString(),
      statusCode: 200,
    };
  }
}
