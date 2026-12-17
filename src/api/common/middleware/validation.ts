import { Request, Response, NextFunction } from "express";
import { sendError } from "../response";

export function sanitizeInput(str: string): string {
  if (!str) return "";
  // Strip HTML tags and dangerous characters
  return str
    .trim()
    .replace(/<[^>]*>?/gm, "")
    .replace(/['";=]/g, "");
}

// Maps country slugs and codes to standard Country Code
export function normalizeCountryCode(input: string): string | null {
  if (!input) return null;
  const clean = sanitizeInput(input).toLowerCase();

  const mapping: Record<string, string> = {
    bd: "BD",
    bangladesh: "BD",
    us: "US",
    usa: "US",
    "united-states": "US",
    unitedstates: "US",
    in: "IN",
    india: "IN",
    pk: "PK",
    pakistan: "PK",
    sa: "SA",
    saudi: "SA",
    "saudi-arabia": "SA",
    saudiarabia: "SA",
  };

  return mapping[clean] || (clean.length === 2 ? clean.toUpperCase() : null);
}

export function validatePriceQueryParams(req: Request, res: Response, next: NextFunction) {
  if (req.query.country) {
    req.query.country = sanitizeInput(req.query.country as string);
  }
  if (req.query.currency) {
    req.query.currency = sanitizeInput(req.query.currency as string).toUpperCase();
  }
  if (req.query.goldType) {
    const goldType = sanitizeInput(req.query.goldType as string).toLowerCase();
    const validKarats = ["24k", "22k", "21k", "18k", "14k", "10k"];
    if (!validKarats.includes(goldType)) {
      return sendError(res, `Invalid goldType/karat '${goldType}'. Allowed values: ${validKarats.join(", ")}`, 400);
    }
    req.query.goldType = goldType;
  }
  next();
}

export function validateCalculatorQueryParams(req: Request, res: Response, next: NextFunction) {
  const countryInput = req.query.country ? sanitizeInput(req.query.country as string) : "US";
  const countryCode = normalizeCountryCode(countryInput);
  if (!countryCode) {
    return sendError(res, `Unsupported or invalid country parameter '${countryInput}'. Examples: BD, US, IN, PK, SA, bangladesh, usa`, 400);
  }

  const weightStr = req.query.weight as string;
  const weight = Number(weightStr);
  if (isNaN(weight) || weight <= 0) {
    return sendError(res, "Query parameter 'weight' must be a positive number greater than zero", 400);
  }

  const unit = req.query.unit ? sanitizeInput(req.query.unit as string).toLowerCase() : "gram";
  const validUnits = ["gram", "bhori", "vhori", "tola", "ounce", "oz"];
  if (!validUnits.includes(unit)) {
    return sendError(res, `Invalid weight unit '${unit}'. Supported units: gram, bhori, tola, ounce`, 400);
  }

  const goldType = req.query.goldType ? sanitizeInput(req.query.goldType as string).toLowerCase() : "24k";
  const validKarats = ["24k", "22k", "21k", "18k", "14k", "10k"];
  if (!validKarats.includes(goldType)) {
    return sendError(res, `Invalid goldType '${goldType}'. Allowed: ${validKarats.join(", ")}`, 400);
  }

  // Attach sanitized params
  req.query.countryCode = countryCode;
  req.query.weightNum = weight.toString();
  req.query.unitClean = unit;
  req.query.goldTypeClean = goldType;

  next();
}

export function validateHistoryQueryParams(req: Request, res: Response, next: NextFunction) {
  const range = req.query.range ? sanitizeInput(req.query.range as string).toLowerCase() : "30d";
  const validRanges = ["7d", "30d", "90d", "1y", "custom"];
  
  if (!validRanges.includes(range)) {
    return sendError(res, `Invalid history range '${range}'. Allowed: 7d, 30d, 90d, 1y, custom`, 400);
  }

  if (range === "custom") {
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    if (!startDate || !endDate || isNaN(Date.parse(startDate)) || isNaN(Date.parse(endDate))) {
      return sendError(res, "Custom range requires valid 'startDate' and 'endDate' in YYYY-MM-DD format", 400);
    }
  }

  const page = Number(req.query.page) || 1;
  const limit = Math.min(Number(req.query.limit) || 20, 100);

  if (page < 1 || limit < 1) {
    return sendError(res, "'page' and 'limit' must be positive integers", 400);
  }

  req.query.pageVal = page.toString();
  req.query.limitVal = limit.toString();
  req.query.rangeVal = range;

  next();
}
