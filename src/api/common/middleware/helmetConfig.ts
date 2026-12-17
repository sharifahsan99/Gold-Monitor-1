import helmet from "helmet";
import { RequestHandler } from "express";

/**
 * Enterprise Helmet HTTP Security Headers Middleware.
 * Enforces strict Content-Security-Policy, HSTS, anti-MIME-sniffing,
 * and iframe compatibility for AI Studio preview & GoldMonitor domain.
 */
export function createHelmetMiddleware(): RequestHandler {
  const isProduction = process.env.NODE_ENV === "production";

  return helmet({
    hidePoweredBy: true,
    noSniff: true,
    xssFilter: false,
    frameguard: false, // Controlled via CSP frame-ancestors so preview embeds work safely

    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },

    hsts: isProduction
      ? {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true,
        }
      : false,

    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        scriptSrc: isProduction
          ? ["'self'", "'unsafe-inline'", "https://www.googletagmanager.com"]
          : ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://www.googletagmanager.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
        connectSrc: ["'self'", "https:", "wss:", "ws:"],
        frameAncestors: [
          "'self'",
          "https://aistudio.google.com",
          "https://*.aistudio.google.com",
          "https://*.google.com",
          "https://*.run.app",
        ],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },

    referrerPolicy: {
      policy: "strict-origin-when-cross-origin",
    },
  });
}
