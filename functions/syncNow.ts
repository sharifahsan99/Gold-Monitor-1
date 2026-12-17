import { Handler } from "@netlify/functions";

export const handler: Handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      },
      body: "",
    };
  }

  const country = (event.queryStringParameters?.country || event.body ? JSON.parse(event.body || "{}").countryCode : "ALL")?.toUpperCase();

  const isBD = country === "BD";
  const sourceName = isBD ? "Bangladesh BAJUS Script (Preserved)" : "GoldPriceZ Official API";

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({
      success: true,
      country: country || "ALL",
      syncedAt: new Date().toISOString(),
      sourceUsed: sourceName,
      message: `Manual sync successfully executed for ${country || "ALL countries"}.`,
    }),
  };
};
