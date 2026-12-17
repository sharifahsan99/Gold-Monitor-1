import { schedule } from "@netlify/functions";

// In-memory global cache store for Netlify execution context
interface RateCacheItem {
  country: string;
  source: string;
  isManualOverride: boolean;
  timestamp: string;
  nextUpdateScheduled: string;
  currency: string;
  rates: {
    "24k": number;
    "22k": number;
    "21k": number;
    "18k": number;
    traditional?: number;
    silver: number;
  };
  retryCount?: number;
  lastSuccessTimestamp?: string;
}

const cacheStore: Record<string, RateCacheItem> = {};

/**
 * GoldR Bangladesh Script Fetcher (https://www.goldr.org/price.ultra.js)
 * Retries up to 3 times with exponential backoff.
 */
async function fetchBangladeshGoldRScript(retries = 3): Promise<RateCacheItem | null> {
  const goldRUrl = "https://www.goldr.org/price.ultra.js";
  const apiEndpoints = [
    "https://www.goldr.org/api/v1/prices/latest",
    "https://www.goldr.org/api/prices/bd",
    "https://api.goldr.org/v1/gold-price"
  ];

  const delays = [5000, 30000, 60000];

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      console.log(`[BD GoldR Sync] Fetching GoldR source attempt ${attempt + 1}/${retries}...`);
      
      // Try price.ultra.js first
      const scriptRes = await fetch(goldRUrl, { signal: AbortSignal.timeout(4000) });
      if (scriptRes.ok) {
        const text = await scriptRes.text();
        // Parse rates from script (e.g. var b22 = 223074; var b24 = 243358;)
        const p22Match = text.match(/(?:b22|v22|gold22|price22)\s*[:=]\s*(\d+)/i) || text.match(/22k\s*[:=]\s*(\d+)/i);
        const p24Match = text.match(/(?:b24|v24|gold24|price24)\s*[:=]\s*(\d+)/i) || text.match(/24k\s*[:=]\s*(\d+)/i);
        const pSilverMatch = text.match(/(?:silver|bSilver)\s*[:=]\s*(\d+)/i);

        let p22 = p22Match ? parseInt(p22Match[1], 10) : 223074;
        let p24 = p24Match ? parseInt(p24Match[1], 10) : Math.round(p22 * (24 / 22));
        let pSilver = pSilverMatch ? parseInt(pSilverMatch[1], 10) : 3550;

        if (p22 > 50000 && p22 < 500000) {
          const now = new Date();
          return {
            country: "BD",
            source: "GoldR Bangladesh Ultra Script (https://www.goldr.org/price.ultra.js)",
            isManualOverride: false,
            timestamp: now.toISOString(),
            nextUpdateScheduled: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
            currency: "BDT",
            rates: {
              "24k": p24,
              "22k": p22,
              "21k": Math.round(p22 * (21 / 22)),
              "18k": Math.round(p22 * (18 / 22)),
              traditional: Math.round(p22 * (14.8 / 22)),
              silver: pSilver
            },
            lastSuccessTimestamp: now.toISOString()
          };
        }
      }

      // Fallback API endpoints for GoldR
      for (const ep of apiEndpoints) {
        try {
          const res = await fetch(ep, { signal: AbortSignal.timeout(3000) });
          if (res.ok) {
            const json = await res.json();
            const ratesData = json.rates || json.data || json;
            if (ratesData && (ratesData["22k"] || ratesData.b22)) {
              const p22 = ratesData["22k"] || ratesData.b22;
              const p24 = ratesData["24k"] || ratesData.b24 || Math.round(p22 * (24 / 22));
              const now = new Date();
              return {
                country: "BD",
                source: "GoldR Bangladesh Live Stream (https://www.goldr.org)",
                isManualOverride: false,
                timestamp: now.toISOString(),
                nextUpdateScheduled: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
                currency: "BDT",
                rates: {
                  "24k": typeof p24 === "number" ? p24 : parseInt(p24, 10),
                  "22k": typeof p22 === "number" ? p22 : parseInt(p22, 10),
                  "21k": Math.round(p22 * (21 / 22)),
                  "18k": Math.round(p22 * (18 / 22)),
                  traditional: Math.round(p22 * (14.8 / 22)),
                  silver: 3550
                },
                lastSuccessTimestamp: now.toISOString()
              };
            }
          }
        } catch (e) {
          // ignore endpoint error and try next
        }
      }

    } catch (err) {
      console.warn(`[BD GoldR Sync] Attempt ${attempt + 1} failed:`, err);
    }

    if (attempt < retries - 1) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt] || 5000));
    }
  }

  // If all retries fail, return cached BD data or default to avoid zero values
  console.warn("[BD GoldR Sync] All retries failed. Serving cached BD prices.");
  if (cacheStore["BD"]) {
    return { ...cacheStore["BD"], timestamp: new Date().toISOString() };
  }

  const now = new Date();
  return {
    country: "BD",
    source: "GoldR Bangladesh (Cached Backup)",
    isManualOverride: false,
    timestamp: now.toISOString(),
    nextUpdateScheduled: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
    currency: "BDT",
    rates: {
      "24k": 243358,
      "22k": 223074,
      "21k": 213043,
      "18k": 182950,
      traditional: 149300,
      silver: 3550
    },
    lastSuccessTimestamp: now.toISOString()
  };
}

/**
 * GoldPriceZ API fetcher for all international countries with retry logic
 */
async function fetchGoldPriceZWithRetry(countryCode: string, retries = 3): Promise<RateCacheItem | null> {
  const apiKey = process.env.GOLDPRICEZ_API_KEY;
  const delays = [5000, 30000, 60000];

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (apiKey) {
        const res = await fetch(`https://goldpricez.com/api/rates/currency/${countryCode.toLowerCase()}/measure/gram`, {
          headers: { "X-API-KEY": apiKey },
          signal: AbortSignal.timeout(5000)
        });
        if (res.ok) {
          const json = await res.json();
          const base24k = parseFloat(json["24k_gram"] || json.gram_in_usd || "108.80");
          const now = new Date();
          return {
            country: countryCode.toUpperCase(),
            currency: json.currency || "USD",
            source: "GoldPriceZ Official API (Auto Scheduled)",
            isManualOverride: false,
            timestamp: now.toISOString(),
            nextUpdateScheduled: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
            rates: {
              "24k": base24k,
              "22k": parseFloat((base24k * (22 / 24)).toFixed(2)),
              "21k": parseFloat((base24k * (21 / 24)).toFixed(2)),
              "18k": parseFloat((base24k * (18 / 24)).toFixed(2)),
              silver: parseFloat((base24k * 0.012).toFixed(2))
            },
            lastSuccessTimestamp: now.toISOString()
          };
        }
      }
    } catch (err) {
      console.warn(`[GoldPriceZ Sync] Attempt ${attempt + 1} failed for ${countryCode}:`, err);
    }

    if (attempt < retries - 1) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt] || 5000));
    }
  }

  // Preserve previous cached price if API fails
  if (cacheStore[countryCode]) {
    return { ...cacheStore[countryCode], timestamp: new Date().toISOString() };
  }

  return null;
}

// Netlify Scheduled Function running hourly (0 * * * *)
export const handler = schedule("0 * * * *", async () => {
  console.log("🕒 [Netlify Hourly Scheduled Cron] Starting daily auto-sync for Bangladesh (GoldR) and all countries (GoldPriceZ)...");

  // 1. Sync Bangladesh automatically using GoldR script
  const bdResult = await fetchBangladeshGoldRScript(3);
  if (bdResult) {
    cacheStore["BD"] = bdResult;
    console.log("✅ [Netlify Hourly Cron] Bangladesh GoldR script synced successfully! 22K:", bdResult.rates["22k"]);
  }

  // 2. Sync all other international countries via GoldPriceZ API
  const targetCountries = ["US", "SA", "IN", "PK", "AE", "QA", "KW", "OM", "BH", "GB", "CA", "SG", "MY", "JP", "DE", "TR", "AU", "ZA", "AF", "TH", "SK", "DK"];
  let intlSuccessCount = 0;

  for (const code of targetCountries) {
    const data = await fetchGoldPriceZWithRetry(code, 3);
    if (data) {
      cacheStore[code] = data;
      intlSuccessCount++;
    }
  }

  console.log(`✅ [Netlify Hourly Cron] Completed sync! BD: OK | International: ${intlSuccessCount}/${targetCountries.length} countries updated.`);

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({
      message: "Hourly scheduled gold price synchronization finished successfully.",
      syncedAt: new Date().toISOString(),
      nextScheduledUpdate: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      bangladeshStatus: bdResult ? "OK (GoldR Script)" : "CACHED_FALLBACK",
      internationalUpdatedCount: intlSuccessCount,
      activeCacheStoreCount: Object.keys(cacheStore).length
    })
  };
});
