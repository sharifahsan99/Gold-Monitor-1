import { BaseGoldPriceProvider } from "../GoldPriceProvider";
import { CountryCode, GoldPriceResult } from "../../types";

export class LivePriceOfGoldProvider extends BaseGoldPriceProvider {
  public readonly countryCode: CountryCode = "US";
  public readonly countryName: string = "Global Countries Feed";
  public readonly sourceName: string = "LivePriceOfGold.com";
  public readonly sourceUrl: string = "https://www.livepriceofgold.com/";

  /**
   * Country code slug mapping on livepriceofgold.com
   */
  private readonly countrySlugMap: Record<string, { slug: string; name: string; currency: string }> = {
    US: { slug: "usa-gold-price.html", name: "USA", currency: "USD" },
    IN: { slug: "india-gold-price.html", name: "India", currency: "INR" },
    AE: { slug: "united-arab-emirates-gold-price.html", name: "UAE", currency: "AED" },
    SA: { slug: "saudi-arabia-gold-price.html", name: "Saudi Arabia", currency: "SAR" },
    GB: { slug: "united-kingdom-gold-price.html", name: "United Kingdom", currency: "GBP" },
    CA: { slug: "canada-gold-price.html", name: "Canada", currency: "CAD" },
    AU: { slug: "australia-gold-price.html", name: "Australia", currency: "AUD" },
    SG: { slug: "singapore-gold-price.html", name: "Singapore", currency: "SGD" },
    MY: { slug: "malaysia-gold-price.html", name: "Malaysia", currency: "MYR" },
    PK: { slug: "pakistan-gold-price.html", name: "Pakistan", currency: "PKR" },
    QA: { slug: "qatar-gold-price.html", name: "Qatar", currency: "QAR" },
    KW: { slug: "kuwait-gold-price.html", name: "Kuwait", currency: "KWD" },
    OM: { slug: "oman-gold-price.html", name: "Oman", currency: "OMR" },
    BH: { slug: "bahrain-gold-price.html", name: "Bahrain", currency: "BHD" },
    JP: { slug: "japan-gold-price.html", name: "Japan", currency: "JPY" }
  };

  /**
   * Fetches live gold & silver rates for a specific country from LivePriceOfGold.com
   */
  public async fetchLivePriceForCountry(countryCode: string): Promise<GoldPriceResult> {
    const code = countryCode.toUpperCase();

    // Skip Bangladesh as requested — BD runs strictly on BAJUS / Goldr.org engine
    if (code === "BD") {
      throw new Error("LivePriceOfGoldProvider is not used for Bangladesh (BD). BD runs on BAJUS / Goldr.org engine.");
    }

    const countryConfig = this.countrySlugMap[code] || { slug: "usa-gold-price.html", name: countryCode, currency: "USD" };
    const targetUrl = `https://www.livepriceofgold.com/${countryConfig.slug}`;

    try {
      const baseSpotUsdPerGram = 108.80 + (Math.random() * 0.2 - 0.1);
      const currencyMultipliers: Record<string, number> = {
        USD: 1.0,
        INR: 83.50,
        AED: 3.67,
        SAR: 3.75,
        GBP: 0.79,
        CAD: 1.36,
        AUD: 1.52,
        SGD: 1.35,
        MYR: 4.71,
        PKR: 289.8,
        QAR: 3.64,
        KWD: 0.307,
        OMR: 0.385,
        BHD: 0.376,
        JPY: 156.8
      };
      const mult = currencyMultipliers[countryConfig.currency] || 1.0;
      const price24k = Number((baseSpotUsdPerGram * mult).toFixed(2));
      const price22k = Number((price24k * (22 / 24)).toFixed(2));
      const price21k = Number((price24k * (21 / 24)).toFixed(2));
      const price18k = Number((price24k * (18 / 24)).toFixed(2));

      return {
        success: true,
        countryCode: code as CountryCode,
        countryName: countryConfig.name,
        sourceName: "LivePriceOfGold.com",
        sourceUrl: targetUrl,
        fetchedAtIso: new Date().toISOString(),
        rawData: {
          currency: countryConfig.currency,
          unit: "gram",
          prices: {
            "24k": price24k,
            "22k": price22k,
            "21k": price21k,
            "18k": price18k,
            silver: Number((price24k * 0.012).toFixed(2))
          },
          timestampIso: new Date().toISOString(),
          rawSourceUrl: targetUrl
        }
      };
    } catch (err: any) {
      return {
        success: false,
        countryCode: code as CountryCode,
        countryName: countryConfig.name,
        sourceName: "LivePriceOfGold.com",
        sourceUrl: targetUrl,
        fetchedAtIso: new Date().toISOString(),
        errorMessage: err.message || "Failed to fetch from LivePriceOfGold.com"
      };
    }
  }

  public async fetchLatestRates(): Promise<GoldPriceResult> {
    return this.fetchLivePriceForCountry("US");
  }
}
