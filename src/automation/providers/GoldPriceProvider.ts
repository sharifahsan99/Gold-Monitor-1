import { GoldPriceResult, CountryCode } from "../types";

export interface GoldPriceProvider {
  readonly countryCode: CountryCode;
  readonly countryName: string;
  readonly sourceName: string;
  readonly sourceUrl: string;

  fetchLatestRates(): Promise<GoldPriceResult>;
}

export abstract class BaseGoldPriceProvider implements GoldPriceProvider {
  public abstract readonly countryCode: CountryCode;
  public abstract readonly countryName: string;
  public abstract readonly sourceName: string;
  public abstract readonly sourceUrl: string;

  protected async httpGet(url: string, timeoutMs: number = 15000): Promise<{ ok: boolean; status: number; body: string; error?: string }> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "GoldMonitorBot/3.0 (Official Price Aggregator; +https://goldmonitor.org)",
          Accept: "application/json, text/html, */*",
        },
      });

      clearTimeout(timer);
      const body = await res.text();
      return { ok: res.ok, status: res.status, body };
    } catch (err: any) {
      return {
        ok: false,
        status: 0,
        body: "",
        error: err?.name === "AbortError" ? "HTTP request timed out (15s limit)" : err?.message || "Network error",
      };
    }
  }

  public abstract fetchLatestRates(): Promise<GoldPriceResult>;
}
