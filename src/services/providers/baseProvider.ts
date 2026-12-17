import { IGoldPriceProvider, ProviderFetchResult, KaratType } from "./types";

export abstract class BaseGoldPriceProvider implements IGoldPriceProvider {
  public abstract readonly countryCode: string;
  public abstract readonly countryNameEn: string;
  public abstract readonly countryNameBn: string;
  public abstract readonly currency: string;
  public abstract readonly currencySymbol: string;
  public abstract readonly sourceName: string;
  public abstract readonly sourceUrl: string;

  /**
   * Safe fetch with 15s timeout default and automatic headers
   */
  protected async safeFetch(
    url: string,
    options: RequestInit = {},
    timeoutMs: number = 15000
  ): Promise<{ ok: boolean; status: number; text: string; error?: string }> {
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeoutMs);

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) GoldMonitorEngine/3.0 (+https://goldmonitor.org)",
          Accept: "application/json, text/html, application/xhtml+xml, */*",
          ...options.headers,
        },
      });

      clearTimeout(id);
      const text = await response.text();

      return {
        ok: response.ok,
        status: response.status,
        text: this.sanitizeHtmlText(text),
      };
    } catch (err: any) {
      return {
        ok: false,
        status: 0,
        text: "",
        error: err?.name === "AbortError" ? "Request timeout (15s exceeded)" : err?.message || "Network error",
      };
    }
  }

  /**
   * Fetch with automatic 3-step retry and configurable delays (30s, 60s, 120s or fast fallback)
   */
  protected async safeFetchWithRetry(
    url: string,
    options: RequestInit = {},
    timeoutMs: number = 15000,
    retryDelaysMs: number[] = [1000, 2000, 3000] // Fast retries for non-blocking server environment
  ): Promise<{ ok: boolean; status: number; text: string; error?: string; attempts: number }> {
    let lastError = "";
    let attempts = 0;

    for (let i = 0; i <= retryDelaysMs.length; i++) {
      attempts++;
      const result = await this.safeFetch(url, options, timeoutMs);
      if (result.ok) {
        return { ...result, attempts };
      }

      lastError = result.error || `HTTP ${result.status}`;
      if (i < retryDelaysMs.length) {
        await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[i]));
      }
    }

    return {
      ok: false,
      status: 0,
      text: "",
      error: `All ${attempts} fetch attempts failed. Last error: ${lastError}`,
      attempts,
    };
  }

  /**
   * Sanitize incoming HTML/JSON strings to avoid malformed scripts or injection
   */
  protected sanitizeHtmlText(input: string): string {
    if (!input) return "";
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");
  }

  /**
   * Validate that all extracted rates are valid, positive numbers.
   * Rejects negative values, missing values, zero, NaN, or unexpected formats.
   */
  protected validateExtractedRates(rates: Partial<Record<KaratType, number>>): boolean {
    if (!rates || typeof rates !== "object" || Object.keys(rates).length === 0) return false;
    for (const key of Object.keys(rates) as KaratType[]) {
      const val = rates[key];
      if (val === undefined || val === null || typeof val !== "number" || isNaN(val) || val <= 0 || !isFinite(val)) {
        return false;
      }
    }
    return true;
  }

  public abstract fetchLatestRates(): Promise<ProviderFetchResult>;
}

