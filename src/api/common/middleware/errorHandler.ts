import { Request, Response, NextFunction } from "express";
import { sendError } from "../response";
import { Logger } from "../../../automation/logs/Logger";

const logger = Logger.getInstance();

/**
 * Centralized Production Global Error Handler Middleware.
 * Catches all uncaught errors, logs internal details securely,
 * hides stack traces from production client responses, and returns
 * clean standardized API error responses.
 */
export function globalErrorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  const isProduction = process.env.NODE_ENV === "production";
  const statusCode = typeof err?.statusCode === "number" ? err.statusCode : typeof err?.status === "number" ? err.status : 500;
  const rawMessage = err?.message || "Internal Server Error";

  // Log error internally with stack trace
  logger.error(
    "GlobalErrorHandler",
    `[${req.method} ${req.url}] Status: ${statusCode} - Error: ${rawMessage}\nStack: ${err?.stack || "(No stack trace)"}`
  );

  // Handle specific CORS policy errors
  if (rawMessage.includes("CORS policy violation")) {
    return sendError(res, rawMessage, 403);
  }

  // Sanitized message for production clients to prevent leaking stack or DB details
  const clientMessage = isProduction && statusCode === 500
    ? "An internal server error occurred while processing your request."
    : rawMessage;

  // In non-production, supply sanitized details if useful for debugging
  const errorDetails = !isProduction && err?.stack ? { debugStack: err.stack.split("\n").slice(0, 5) } : undefined;

  return sendError(res, clientMessage, statusCode, errorDetails);
}

/**
 * Fallback 404 Handler for undefined API routes.
 */
export function notFoundHandler(req: Request, res: Response) {
  logger.warn("NotFoundHandler", `404 Not Found requested: ${req.method} ${req.originalUrl}`);
  return sendError(res, `Endpoint not found: ${req.method} ${req.originalUrl}`, 404);
}
