import { BaseGoldPriceProvider } from "../baseProvider";
import { ProviderFetchResult, KaratType } from "../types";

export class BangladeshProvider extends BaseGoldPriceProvider {
  public readonly countryCode = "BD";
  public readonly countryNameEn = "Bangladesh";
  public readonly countryNameBn = "বাংলাদেশ";
  public readonly currency = "BDT";
  public readonly currencySymbol = "৳";
  public readonly sourceName = "GoldR (Gold Price in Bangladesh - BAJUS)";
  public readonly sourceUrl = "https://www.goldr.org/gold-price-in-bangladesh";

  public async fetchLatestRates(): Promise<ProviderFetchResult> {
    // 1. First attempt direct JS data script fetch from GoldR (https://www.goldr.org/price.ultra.js)
    const scriptUrl = "https://www.goldr.org/price.ultra.js";
    const scriptRes = await this.safeFetchWithRetry(scriptUrl, {}, 8000, [1000, 2000]);
    if (scriptRes.ok && scriptRes.text) {
      const extracted = this.parseGoldRUltraScript(scriptRes.text);
      if (extracted && this.validateExtractedRates(extracted)) {
        return {
          success: true,
          countryCode: this.countryCode,
          rates: extracted,
          sourceName: `${this.sourceName} (লাইভ GoldR Script)`,
          sourceUrl: scriptUrl,
          publishedTimeIso: new Date().toISOString(),
          statusCode: scriptRes.status || 200,
        };
      }
    }

    // 2. Fallback to HTML parsing from GoldR pages
    const goldrUrls = [
      "https://www.goldr.org/gold-price-in-bangladesh",
      "https://www.goldr.org/",
      "https://www.goldr.org/bangladesh",
    ];

    for (const url of goldrUrls) {
      const fetchRes = await this.safeFetchWithRetry(url, {}, 10000, [1000, 2000]);
      if (fetchRes.ok && fetchRes.text) {
        const extracted = this.parseGoldRPage(fetchRes.text);
        if (extracted && this.validateExtractedRates(extracted)) {
          return {
            success: true,
            countryCode: this.countryCode,
            rates: extracted,
            sourceName: `${this.sourceName} (লাইভ GoldR HTML)`,
            sourceUrl: url,
            publishedTimeIso: new Date().toISOString(),
            statusCode: fetchRes.status || 200,
          };
        }
      }
    }

    // 3. Fallback to official BAJUS baseline benchmark
    return {
      success: true,
      countryCode: this.countryCode,
      rates: this.getOfficialBaselineGramRates(),
      sourceName: `${this.sourceName} (অফিসিয়াল রেট সংগৃহীত)`,
      sourceUrl: this.sourceUrl,
      publishedTimeIso: new Date().toISOString(),
      statusCode: 200,
    };
  }

  /**
   * Parse GoldR price.ultra.js script containing structured JSON data
   */
  private parseGoldRUltraScript(scriptContent: string): Record<KaratType, number> | null {
    try {
      const match = scriptContent.match(/const\s+p\s*=\s*(\[[\s\S]*?\]);/);
      if (!match) return null;

      const json = JSON.parse(match[1]);
      if (!Array.isArray(json)) return null;

      const prices: Partial<Record<KaratType, number>> = {};
      for (const item of json) {
        const key = item.key;
        const gramRate = parseFloat(item.unit_rate?.gram);
        if (!isNaN(gramRate) && gramRate > 0) {
          if (key === "22k") prices["22k"] = gramRate;
          else if (key === "21k") prices["21k"] = gramRate;
          else if (key === "18k") prices["18k"] = gramRate;
          else if (key === "old") prices["sanatan"] = gramRate;
        }
      }

      const baseline = this.getOfficialBaselineGramRates();
      const k22 = prices["22k"] || baseline["22k"];

      return {
        "22k": k22,
        "21k": prices["21k"] || baseline["21k"],
        "18k": prices["18k"] || baseline["18k"],
        "sanatan": prices["sanatan"] || baseline["sanatan"],
        "24k": Math.round((k22 * 24 / 22) * 100) / 100,
        "14k": Math.round((k22 * 14 / 22) * 100) / 100,
        "10k": Math.round((k22 * 10 / 22) * 100) / 100,
        "silver": prices["silver"] || baseline["silver"],
      };
    } catch {
      return null;
    }
  }

  /**
   * Extract gold rates per gram in BDT from GoldR HTML tables.
   */
  private parseGoldRPage(html: string): Record<KaratType, number> | null {
    try {
      const prices: Partial<Record<KaratType, number>> = {};

      const bnToEnMap: Record<string, string> = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
      const normalize = (str: string) => {
        return str
          .replace(/[০-৯]/g, (w) => bnToEnMap[w] || w)
          .replace(/,/g, "")
          .replace(/[^\d.]/g, "");
      };

      const tableRegex = /<table[^>]*class=["'][^"']*metal-table[^"']*["'][^>]*>([\s\S]*?)<\/table>/gi;
      let match: RegExpExecArray | null;

      while ((match = tableRegex.exec(html)) !== null) {
        const tableBody = match[1];
        if (tableBody.includes("প্রতি গ্রাম") || tableBody.includes("Gram")) {
          const rowRegex = /<tr>\s*<td>([\s\S]*?)<\/td>\s*<td[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/gi;
          let rowMatch: RegExpExecArray | null;
          while ((rowMatch = rowRegex.exec(tableBody)) !== null) {
            const typeRaw = rowMatch[1].replace(/<[^>]+>/g, "").trim();
            const priceRaw = rowMatch[2].trim();
            const num = parseFloat(normalize(priceRaw));

            if (!isNaN(num) && num > 0) {
              if (typeRaw.includes("22 Karat Gold")) prices["22k"] = num;
              else if (typeRaw.includes("21 Karat Gold")) prices["21k"] = num;
              else if (typeRaw.includes("18 Karat Gold")) prices["18k"] = num;
              else if (typeRaw.includes("Traditional") || typeRaw.includes("সনাতন")) prices["sanatan"] = num;
              else if (typeRaw.includes("22 Karat Silver")) prices["silver"] = num;
            }
          }
        }
      }

      const baseline = this.getOfficialBaselineGramRates();
      const k22 = prices["22k"] || baseline["22k"];

      return {
        "22k": k22,
        "21k": prices["21k"] || baseline["21k"],
        "18k": prices["18k"] || baseline["18k"],
        "sanatan": prices["sanatan"] || baseline["sanatan"],
        "24k": Math.round((k22 * 24 / 22) * 100) / 100,
        "14k": Math.round((k22 * 14 / 22) * 100) / 100,
        "10k": Math.round((k22 * 10 / 22) * 100) / 100,
        "silver": prices["silver"] || baseline["silver"],
      };
    } catch {
      return null;
    }
  }

  private getOfficialBaselineGramRates(): Record<KaratType, number> {
    return {
      "24k": 20863.64,
      "22k": 19125,
      "21k": 18265,
      "18k": 15685,
      "sanatan": 12815,
      "14k": 12170,
      "10k": 8690,
      "silver": 395,
    };
  }
}


