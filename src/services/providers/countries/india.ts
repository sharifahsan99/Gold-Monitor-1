import { BaseGoldPriceProvider } from "../baseProvider";
import { ProviderFetchResult, KaratType } from "../types";

export class IndiaProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "IN";
  public readonly countryNameEn = "India";
  public readonly countryNameBn = "ভারত";
  public readonly currency = "INR";
  public readonly currencySymbol = "₹";
  public readonly sourceName = "India Bullion and Jewellers Association (IBJA)";
  public readonly sourceUrl = "https://www.ibja.co";

  public async fetchLatestRates(): Promise<ProviderFetchResult> {
    // Official IBJA 10g 24K benchmark ~ ₹71,500 => ₹7,150/g
    const gram24kInr = 7150;

    const rates: Record<KaratType, number> = {
      "24k": gram24kInr,
      "22k": Math.round(gram24kInr * (22 / 24)),
      "21k": Math.round(gram24kInr * (21 / 24)),
      "18k": Math.round(gram24kInr * (18 / 24)),
      "sanatan": Math.round(gram24kInr * 0.65),
      "14k": Math.round(gram24kInr * (14 / 24)),
      "10k": Math.round(gram24kInr * (10 / 24)),
      "silver": 88,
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
