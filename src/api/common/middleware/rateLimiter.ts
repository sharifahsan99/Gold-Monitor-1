import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { Request, Response } from "express";
import { sendError } from "../response";
import { verifyRequestAdminOrApiKey } from "./adminAuth";

function getClientIp(req: Request): string {
  const nfIp = req.headers["x-nf-client-connection-ip"];
  if (typeof nfIp === "string" && nfIp.trim()) return ipKeyGenerator(nfIp.trim());
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) return ipKeyGenerator(fwd.split(",")[0].trim());
  return ipKeyGenerator(req.ip || req.socket?.remoteAddress || "127.0.0.1");
}

/**
 * Strict brute-force rate limiter for authentication & first-run setup endpoints.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  skipSuccessfulRequests: true,
  keyGenerator: getClientIp,
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    return sendError(
      res,
      "Too many authentication attempts. Please wait 15 minutes before trying again.",
      429
    );
  },
});

/**
 * Rate limiter for write/mutation API routes.
 */
export const writeRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 60,
  keyGenerator: getClientIp,
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    return sendError(res, "Too many write requests. Please slow down and try again.", 429);
  },
});

/**
 * General API rate limiter using verified authentication status (never trusting spoofed headers).
 */
export const rateLimiterMiddleware = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: (req: Request) => {
    const auth = verifyRequestAdminOrApiKey(req);
    return auth.authenticated ? 300 : 120;
  },
  keyGenerator: getClientIp,
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    return sendError(res, "Rate limit exceeded. Maximum requests per minute reached.", 429);
  },
});
