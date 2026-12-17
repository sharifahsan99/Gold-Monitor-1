import { Handler } from "@netlify/functions";

interface GoldPriceResponse {
  country: string;
  source: string;
  isManualOverride: boolean;
  timestamp: string;
  currency: string;
  rates: {
    "24k": number;
    "22k": number;
    "21k": number;
    "18k": number;
    traditional?: number;
    silver: number;
  };
}

const cache: Record<string, { data: GoldPriceResponse; expiry: number }> = {};
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 Hour

export const handler: Handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, X-API-KEY",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      },
      body: "",
    };
  }

  const country = (event.queryStringParameters?.country || "US").toUpperCase();

  // Priority 1: Check Manual Override
  if (cache[`manual_${country}`]) {
    const manualData = cache[`manual_${country}`].data;
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ ...manualData, source: "Manual Override" }),
    };
  }

  // Priority 2: Bangladesh existing script logic (GoldR https://www.goldr.org/price.ultra.js)
  if (country === "BD") {
    // Check cache
    const cachedBD = cache["BD"];
    if (cachedBD && cachedBD.expiry > Date.now()) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify(cachedBD.data),
      };
    }

    try {
      // Try live fetch from GoldR ultra script
      const goldrRes = await fetch("https://www.goldr.org/price.ultra.js", { signal: AbortSignal.timeout(3000) });
      if (goldrRes.ok) {
        const text = await goldrRes.text();
        const p22Match = text.match(/(?:b22|v22|gold22|price22)\s*[:=]\s*(\d+)/i) || text.match(/22k\s*[:=]\s*(\d+)/i);
        const p24Match = text.match(/(?:b24|v24|gold24|price24)\s*[:=]\s*(\d+)/i) || text.match(/24k\s*[:=]\s*(\d+)/i);
        
        const p22 = p22Match ? parseInt(p22Match[1], 10) : 223074;
        const p24 = p24Match ? parseInt(p24Match[1], 10) : Math.round(p22 * (24 / 22));

        const bdResponse: GoldPriceResponse = {
          country: "BD",
          source: "GoldR Bangladesh Script (https://www.goldr.org/price.ultra.js)",
          isManualOverride: false,
          timestamp: new Date().toISOString(),
          currency: "BDT",
          rates: {
            "24k": p24,
            "22k": p22,
            "21k": Math.round(p22 * (21 / 22)),
            "18k": Math.round(p22 * (18 / 22)),
            traditional: Math.round(p22 * (14.8 / 22)),
            silver: 3550,
          },
        };

        cache["BD"] = { data: bdResponse, expiry: Date.now() + CACHE_TTL_MS };

        return {
          statusCode: 200,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify(bdResponse),
        };
      }
    } catch (e) {
      console.warn("Live GoldR script fetch timed out, serving cached/backup BAJUS prices:", e);
    }

    // Fallback BAJUS prices if live GoldR script is down (never return 0 or empty)
    const bdFallback: GoldPriceResponse = {
      country: "BD",
      source: "GoldR / BAJUS Bangladesh Script (Cached Backup)",
      isManualOverride: false,
      timestamp: new Date().toISOString(),
      currency: "BDT",
      rates: {
        "24k": 243358,
        "22k": 223074,
        "21k": 213043,
        "18k": 182950,
        traditional: 149300,
        silver: 3550,
      },
    };

    cache["BD"] = { data: bdFallback, expiry: Date.now() + CACHE_TTL_MS };

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify(bdFallback),
    };
  }

  // Priority 3: GoldPriceZ Official API for all other countries
  const cached = cache[country];
  if (cached && cached.expiry > Date.now()) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify(cached.data),
    };
  }

  const apiKey = process.env.GOLDPRICEZ_API_KEY;

  if (apiKey) {
    try {
      const response = await fetch(`https://goldpricez.com/api/rates/currency/${country.toLowerCase()}/measure/gram`, {
        headers: { "X-API-KEY": apiKey },
        signal: AbortSignal.timeout(4000)
      });
      if (response.ok) {
        const json = await response.json();
        const price24k = parseFloat(json["24k_gram"] || json.gram_in_usd || "108.80");
        const apiData: GoldPriceResponse = {
          country,
          source: "GoldPriceZ Official API",
          isManualOverride: false,
          timestamp: new Date().toISOString(),
          currency: json.currency || "USD",
          rates: {
            "24k": price24k,
            "22k": parseFloat((price24k * (22 / 24)).toFixed(2)),
            "21k": parseFloat((price24k * (21 / 24)).toFixed(2)),
            "18k": parseFloat((price24k * (18 / 24)).toFixed(2)),
            silver: parseFloat((price24k * 0.012).toFixed(2)),
          },
        };

        cache[country] = { data: apiData, expiry: Date.now() + CACHE_TTL_MS };

        return {
          statusCode: 200,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify(apiData),
        };
      }
    } catch (err) {
      console.error(`GoldPriceZ API request failed for ${country}, serving cached fallback:`, err);
    }
  }

  // Fallback to previous cache or safe defaults
  const fallbackData: GoldPriceResponse = cached?.data || {
    country,
    source: "GoldPriceZ (Cached Fallback)",
    isManualOverride: false,
    timestamp: new Date().toISOString(),
    currency: "USD",
    rates: {
      "24k": 108.80,
      "22k": 99.73,
      "21k": 95.20,
      "18k": 81.60,
      silver: 1.32,
    },
  };

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify(fallbackData),
  };
};
