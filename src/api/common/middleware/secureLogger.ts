import { Request, Response, NextFunction } from "express";
import { Logger } from "../../../automation/logs/Logger";

const logger = Logger.getInstance();

const SENSITIVE_KEYS = new Set([
  "authorization",
  "x-api-key",
  "x-api-token",
  "x-signature",
  "cookie",
  "set-cookie",
  "password",
  "secret",
  "token",
  "apikey",
  "key",
  "accesstoken",
  "refreshtoken",
  "creditcard",
  "pin",
  "cvv",
]);

/**
 * Deeply redacts sensitive keys in an object or string representation.
 */
function redactSecrets(obj: any): any {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj !== "object") {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => redactSecrets(item));
  }

  const sanitized: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEYS.has(lowerKey)) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof val === "object" && val !== null) {
      sanitized[key] = redactSecrets(val);
    } else {
      sanitized[key] = val;
    }
  }

  return sanitized;
}

/**
 * Secure HTTP Request Logging Middleware.
 * Automatically redacts sensitive passwords, tokens, API keys, and headers from logs.
 */
export function secureRequestLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  const clientIp = req.ip || req.socket.remoteAddress || "unknown-ip";

  // Redact headers for safe logging
  const safeHeaders: Record<string, string> = {};
  for (const [hName, hVal] of Object.entries(req.headers)) {
    if (SENSITIVE_KEYS.has(hName.toLowerCase())) {
      safeHeaders[hName] = "[REDACTED]";
    } else {
      safeHeaders[hName] = Array.isArray(hVal) ? hVal.join(", ") : hVal || "";
    }
  }

  res.on("finish", () => {
    const durationMs = Date.now() - startTime;
    const statusCode = res.statusCode;

    // Only log API routes to keep console logs clean
    if (req.originalUrl.startsWith("/api")) {
      const level = statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
      const logMessage = `HTTP ${req.method} ${req.originalUrl} - Status ${statusCode} (${durationMs}ms) [IP: ${clientIp}]`;

      if (level === "error") {
        logger.error("SecureLogger", logMessage);
      } else if (level === "warn") {
        logger.warn("SecureLogger", logMessage);
      } else {
        logger.info("SecureLogger", logMessage);
      }
    }
  });

  next();
}

export { redactSecrets };
