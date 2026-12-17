import { Handler } from "@netlify/functions";

// Global cache store for serverless execution environment
const globalCacheStore: Record<string, { data: any; cachedAt: string; ttlMs: number }> = {};

export const handler: Handler = async (event) => {
  if (event.httpMethod === "POST") {
    try {
      const body = JSON.parse(event.body || "{}");
      const { country, rates, source, ttlMinutes = 60 } = body;

      if (!country || !rates) {
        return {
          statusCode: 400,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify({ error: "country and rates are required" }),
        };
      }

      globalCacheStore[country.toUpperCase()] = {
        data: { country: country.toUpperCase(), rates, source: source || "Cached Serverless Store" },
        cachedAt: new Date().toISOString(),
        ttlMs: ttlMinutes * 60 * 1000,
      };

      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ success: true, cached: globalCacheStore[country.toUpperCase()] }),
      };
    } catch (err) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ error: "Invalid JSON body" }),
      };
    }
  }

  const country = (event.queryStringParameters?.country || "").toUpperCase();
  if (country) {
    const item = globalCacheStore[country];
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ country, cached: item || null }),
    };
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({ allCachedCountries: Object.keys(globalCacheStore), store: globalCacheStore }),
  };
};
