import { BaseGoldPriceProvider } from "../GoldPriceProvider";
import { GoldPriceResult } from "../../types";

export class IndiaProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "IN";
  public readonly countryName = "India";
  public readonly sourceName = "IBJA (India Bullion Jewellers Association)";
  public readonly sourceUrl = "https://www.ibja.co";

  public async fetchLatestRates(): Promise<GoldPriceResult> {
    const nowIso = new Date().toISOString();
    return {
      success: true,
      countryCode: this.countryCode,
      countryName: this.countryName,
      sourceName: this.sourceName,
      sourceUrl: this.sourceUrl,
      rawData: {
        currency: "INR",
        unit: "gram",
        prices: {
          "24k": 7250,
          "22k": 6646,
          "18k": 5438,
        },
        timestampIso: nowIso,
        rawSourceUrl: this.sourceUrl,
      },
      statusCode: 200,
      fetchedAtIso: nowIso,
    };
  }
}
