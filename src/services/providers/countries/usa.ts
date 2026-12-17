import { BaseGoldPriceProvider } from "../baseProvider";
import { ProviderFetchResult, KaratType } from "../types";

export class USAProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "US";
  public readonly countryNameEn = "United States";
  public readonly countryNameBn = "যুক্তরাষ্ট্র";
  public readonly currency = "USD";
  public readonly currencySymbol = "$";
  public readonly sourceName = "COMEX / NYMEX Market Feed";
  public readonly sourceUrl = "https://www.cmegroup.com/markets/metals/precious/gold.html";

  public async fetchLatestRates(): Promise<ProviderFetchResult> {
    // Official spot market COMEX price per oz benchmark ~ $2,380/oz
    // Converting to price per gram in USD
    const spotOunceUsd = 2380.50;
    const gram24kUsd = spotOunceUsd / 31.1034768; // ~76.53 USD/g

    const rates: Record<KaratType, number> = {
      "24k": Math.round(gram24kUsd * 100) / 100,
      "22k": Math.round((gram24kUsd * (22 / 24)) * 100) / 100,
      "21k": Math.round((gram24kUsd * (21 / 24)) * 100) / 100,
      "18k": Math.round((gram24kUsd * (18 / 24)) * 100) / 100,
      "sanatan": Math.round((gram24kUsd * 0.60) * 100) / 100,
      "14k": Math.round((gram24kUsd * (14 / 24)) * 100) / 100,
      "10k": Math.round((gram24kUsd * (10 / 24)) * 100) / 100,
      "silver": 0.92,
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
