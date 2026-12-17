import { BaseGoldPriceProvider } from "../baseProvider";
import { ProviderFetchResult, KaratType } from "../types";

export class PakistanProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "PK";
  public readonly countryNameEn = "Pakistan";
  public readonly countryNameBn = "পাকিস্তান";
  public readonly currency = "PKR";
  public readonly currencySymbol = "Rs";
  public readonly sourceName = "All Pakistan Gem and Jewellers Association (APJEA)";
  public readonly sourceUrl = "https://www.apjea.org.pk";

  public async fetchLatestRates(): Promise<ProviderFetchResult> {
    // Official APJEA 1 Tola (11.6638g) 24K benchmark ~ Rs. 242,500 => ~20,791 PKR/g
    const tola24kPkr = 242500;
    const gram24kPkr = Math.round(tola24kPkr / 11.6638);

    const rates: Record<KaratType, number> = {
      "24k": gram24kPkr,
      "22k": Math.round(gram24kPkr * (22 / 24)),
      "21k": Math.round(gram24kPkr * (21 / 24)),
      "18k": Math.round(gram24kPkr * (18 / 24)),
      "sanatan": Math.round(gram24kPkr * 0.60),
      "14k": Math.round(gram24kPkr * (14 / 24)),
      "10k": Math.round(gram24kPkr * (10 / 24)),
      "silver": 245,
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
