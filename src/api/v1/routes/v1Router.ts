import { Router } from "express";
import { PriceController } from "../controllers/PriceController";
import { CalculatorController } from "../controllers/CalculatorController";
import { SystemController } from "../controllers/SystemController";
import { rateLimiterMiddleware } from "../../common/middleware/rateLimiter";
import { cacheMiddleware } from "../../common/middleware/cacheMiddleware";
import {
  validatePriceQueryParams,
  validateCalculatorQueryParams,
  validateHistoryQueryParams,
} from "../../common/middleware/validation";
import { openApiSpec, getSwaggerDocsHtml } from "../openapi/openapiSpec";

export const v1Router = Router();

const priceController = new PriceController();
const calculatorController = new CalculatorController();
const systemController = new SystemController();

// Apply Rate Limiter Middleware to all v1 API endpoints
v1Router.use(rateLimiterMiddleware);

// OpenAPI Spec & Interactive Documentation
v1Router.get("/openapi.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.json(openApiSpec);
});

v1Router.get("/docs", (req, res) => {
  res.setHeader("Content-Type", "text/html");
  res.send(getSwaggerDocsHtml());
});

// Supported Countries
v1Router.get("/countries", cacheMiddleware(300), priceController.getCountries);

// Latest Gold Prices across all or filtered
v1Router.get("/prices", validatePriceQueryParams, cacheMiddleware(60), priceController.getPrices);

// Country Specific Latest Prices
v1Router.get("/prices/:country", cacheMiddleware(60), priceController.getCountryPrices);

// Historical Price Records
v1Router.get("/history/:country", validateHistoryQueryParams, cacheMiddleware(60), priceController.getHistory);

// Calculator
v1Router.get("/calculator", validateCalculatorQueryParams, cacheMiddleware(30), calculatorController.calculate);

// System & Scheduler Status
v1Router.get("/status", cacheMiddleware(15), systemController.getStatus);

// Providers Health Metrics
v1Router.get("/providers", cacheMiddleware(30), systemController.getProviders);
