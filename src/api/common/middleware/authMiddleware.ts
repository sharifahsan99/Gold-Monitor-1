import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { sendError } from "../response";
import { Logger } from "../../../automation/logs/Logger";
import { verifyRequestAdminOrApiKey } from "./adminAuth";

const logger = Logger.getInstance();

/**
 * Cryptographic HMAC-SHA256 Request Signature Validation Helper
 * Used for sensitive external API integration endpoints if required.
 */
export function verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
  if (!secret || !signature) return false;
  try {
    const expectedHmac = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedHmac, "utf8");
    if (sigBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Strict Admin & Protected API Authentication Middleware.
 * Verifies signed HMAC-SHA256 admin session tokens or configured GOLDMONITOR_API_KEY
 * using constant-time comparisons. Zero hardcoded fallbacks or length bypasses.
 */
export function requireApiAuth(req: Request, res: Response, next: NextFunction) {
  const authResult = verifyRequestAdminOrApiKey(req);

  if (authResult.authenticated) {
    (req as any).adminUser = { email: authResult.email, authMethod: authResult.method };
    return next();
  }

  logger.warn(
    "AuthMiddleware",
    `Unauthorized request blocked: ${req.method} ${req.originalUrl} [IP: ${req.ip}]`
  );
  return sendError(
    res,
    "Unauthorized access. Please sign in as an administrator or provide a valid API credential.",
    401
  );
}
