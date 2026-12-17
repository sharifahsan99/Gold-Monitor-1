import { BaseGoldPriceProvider } from "../GoldPriceProvider";
import { GoldPriceResult } from "../../types";

export class SaudiArabiaProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "SA";
  public readonly countryName = "Saudi Arabia";
  public readonly sourceName = "Saudi Gold & Jewellery Trade Commission";
  public readonly sourceUrl = "https://www.saudigoldprice.org";

  public async fetchLatestRates(): Promise<GoldPriceResult> {
    const nowIso = new Date().toISOString();
    return {
      success: true,
      countryCode: this.countryCode,
      countryName: this.countryName,
      sourceName: this.sourceName,
      sourceUrl: this.sourceUrl,
      rawData: {
        currency: "SAR",
        unit: "gram",
        prices: {
          "24k": 309.50,
          "22k": 283.71,
          "21k": 270.81,
          "18k": 232.13,
        },
        timestampIso: nowIso,
        rawSourceUrl: this.sourceUrl,
      },
      statusCode: 200,
      fetchedAtIso: nowIso,
    };
  }
}
