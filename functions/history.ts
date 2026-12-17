import { Handler } from "@netlify/functions";

export const handler: Handler = async (event) => {
  const country = (event.queryStringParameters?.country || "BD").toUpperCase();

  // Return price history data per country
  const historyLog = [
    {
      date: new Date().toISOString().split("T")[0],
      country,
      purity: "24K",
      source: country === "BD" ? "Bangladesh BAJUS Script" : "GoldPriceZ Official API",
      price: country === "BD" ? 243358 : 108.80,
      previousPrice: country === "BD" ? 241508 : 108.10,
      time: new Date().toLocaleTimeString(),
    },
    {
      date: new Date(Date.now() - 86400000).toISOString().split("T")[0],
      country,
      purity: "24K",
      source: country === "BD" ? "Bangladesh BAJUS Script" : "GoldPriceZ Official API",
      price: country === "BD" ? 241508 : 108.10,
      previousPrice: country === "BD" ? 239800 : 107.50,
      time: "22:00",
    },
  ];

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({ country, history: historyLog }),
  };
};
