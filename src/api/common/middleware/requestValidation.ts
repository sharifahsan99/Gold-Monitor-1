import { Request, Response, NextFunction } from "express";
import { sendError } from "../response";

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isInvalidNumber(val: any): boolean {
  return typeof val === "number" && (isNaN(val) || !isFinite(val));
}

function findInvalidValueInObject(obj: any, path: string = "", depth: number = 0): string | null {
  if (obj === null || obj === undefined) {
    return null;
  }

  if (depth > 25) {
    return "Request payload exceeds maximum nesting depth";
  }

  if (isInvalidNumber(obj)) {
    return `Invalid numeric value (NaN or Infinity) found at path '${path}'`;
  }

  if (typeof obj === "object") {
    for (const key of Object.keys(obj)) {
      if (BLOCKED_KEYS.has(key)) {
        return `Forbidden property name '${key}' in request payload`;
      }
      const currentPath = path ? `${path}.${key}` : key;
      const value = obj[key];

      if (isInvalidNumber(value)) {
        return `Invalid numeric value (NaN or Infinity) found at '${currentPath}'`;
      }

      if (typeof value === "object" && value !== null) {
        const subResult = findInvalidValueInObject(value, currentPath, depth + 1);
        if (subResult) return subResult;
      }
    }
  }

  return null;
}

/**
 * Centralized Request Payload Validation Middleware.
 */
export function centralizedPayloadValidator(req: Request, res: Response, next: NextFunction) {
  if (req.query) {
    const invalidQueryError = findInvalidValueInObject(req.query, "query");
    if (invalidQueryError) {
      return sendError(res, invalidQueryError, 400);
    }
  }

  if (req.params) {
    const invalidParamError = findInvalidValueInObject(req.params, "params");
    if (invalidParamError) {
      return sendError(res, invalidParamError, 400);
    }
  }

  if (req.body && Object.keys(req.body).length > 0) {
    const invalidBodyError = findInvalidValueInObject(req.body, "body");
    if (invalidBodyError) {
      return sendError(res, invalidBodyError, 400);
    }
  }

  next();
}

/**
 * Middleware to catch JSON body parsing errors (malformed JSON or oversized payload).
 */
export function jsonBodyErrorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (err) {
    if (err.type === "entity.too.large") {
      return sendError(res, "Request payload exceeds maximum allowed size", 413);
    }

    if (err instanceof SyntaxError && "body" in err) {
      return sendError(res, "Malformed JSON request payload syntax", 400);
    }
  }
  next(err);
}
