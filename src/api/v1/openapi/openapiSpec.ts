export const openApiSpec = {
  openapi: "3.0.0",
  info: {
    title: "GoldMonitor Public REST API",
    version: "1.0.0",
    description:
      "Production-ready REST API for GoldMonitor. Provides real-time and historical gold prices, multi-country conversion rates, currency calculators, provider health metrics, and automated scheduler statuses.",
    contact: {
      name: "GoldMonitor API Support",
      email: "support@goldmonitor.org",
    },
  },
  servers: [
    {
      url: "/api/v1",
      description: "Production API v1 Endpoint",
    },
  ],
  paths: {
    "/countries": {
      get: {
        summary: "Get supported countries",
        description: "Returns metadata for all supported countries including currency codes, symbols, available karats, and supported units.",
        responses: {
          "200": {
            description: "List of supported countries",
          },
        },
      },
    },
    "/prices": {
      get: {
        summary: "Get latest gold prices",
        description: "Returns the latest spot gold prices filtered by country, currency, or karat type.",
        parameters: [
          {
            name: "country",
            in: "query",
            description: "Country code or slug (e.g. BD, US, IN, PK, SA, bangladesh, usa)",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "currency",
            in: "query",
            description: "Currency code filter (e.g. BDT, USD, INR, PKR, SAR)",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "goldType",
            in: "query",
            description: "Karat type filter (e.g. 24k, 22k, 21k, 18k)",
            required: false,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Latest gold prices data" },
          "400": { description: "Invalid parameters" },
        },
      },
    },
    "/prices/{country}": {
      get: {
        summary: "Get country specific gold prices",
        description: "Returns latest prices and unit breakdowns for a specific country.",
        parameters: [
          {
            name: "country",
            in: "path",
            required: true,
            description: "Country code or slug (e.g., bangladesh, usa, india, pakistan, saudi-arabia, BD, US)",
            schema: { type: "string" },
          },
          {
            name: "goldType",
            in: "query",
            required: false,
            description: "Filter specific karat (24k, 22k, 21k, 18k)",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Country gold price object" },
          "404": { description: "Country not found" },
        },
      },
    },
    "/history/{country}": {
      get: {
        summary: "Get historical gold price logs",
        description: "Supports ranges: 7d, 30d, 90d, 1y or custom date range (startDate, endDate).",
        parameters: [
          {
            name: "country",
            in: "path",
            required: true,
            description: "Country slug or code",
            schema: { type: "string" },
          },
          {
            name: "range",
            in: "query",
            required: false,
            description: "History range: 7d, 30d, 90d, 1y, custom (default: 30d)",
            schema: { type: "string", enum: ["7d", "30d", "90d", "1y", "custom"] },
          },
          {
            name: "startDate",
            in: "query",
            required: false,
            description: "Start date for custom range (YYYY-MM-DD)",
            schema: { type: "string" },
          },
          {
            name: "endDate",
            in: "query",
            required: false,
            description: "End date for custom range (YYYY-MM-DD)",
            schema: { type: "string" },
          },
          {
            name: "page",
            in: "query",
            required: false,
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer", default: 20 },
          },
        ],
        responses: {
          "200": { description: "Historical records array with pagination metadata" },
        },
      },
    },
    "/calculator": {
      get: {
        summary: "Calculate gold value",
        description: "Calculates total gold value given country, karat type, weight, and unit.",
        parameters: [
          {
            name: "country",
            in: "query",
            required: false,
            description: "Country code or slug (default: US)",
            schema: { type: "string" },
          },
          {
            name: "goldType",
            in: "query",
            required: false,
            description: "Karat type: 24k, 22k, 21k, 18k, 14k, 10k (default: 24k)",
            schema: { type: "string" },
          },
          {
            name: "weight",
            in: "query",
            required: true,
            description: "Numeric weight of gold",
            schema: { type: "number" },
          },
          {
            name: "unit",
            in: "query",
            required: false,
            description: "Weight unit: gram, bhori, tola, ounce (default: gram)",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Calculated gold price result" },
          "400": { description: "Invalid calculation parameters" },
        },
      },
    },
    "/status": {
      get: {
        summary: "Get system and scheduler status",
        description: "Returns provider summary, last update timestamp, next update timestamp, and worker metrics.",
        responses: {
          "200": { description: "System status object" },
        },
      },
    },
    "/providers": {
      get: {
        summary: "Get provider health metrics",
        description: "Returns active providers, health status, response times, and source links.",
        responses: {
          "200": { description: "Array of provider details" },
        },
      },
    },
  },
};

export function getSwaggerDocsHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>GoldMonitor Public REST API v1 Documentation</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
  <style>
    body { margin: 0; padding: 0; background-color: #0f172a; font-family: sans-serif; }
    .swagger-ui { max-width: 1200px; margin: 0 auto; padding: 20px; color: #f8fafc; }
    .swagger-ui .topbar { display: none; }
    .swagger-ui .info { margin: 20px 0; color: #f8fafc; }
    .swagger-ui .info .title { color: #f59e0b; font-weight: 700; }
    .swagger-ui .scheme-container { background: #1e293b; border-radius: 8px; box-shadow: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function() {
      SwaggerUIBundle({
        url: "/api/v1/openapi.json",
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIBundle.SwaggerUIStandalonePreset
        ],
      });
    };
  </script>
</body>
</html>`;
}
