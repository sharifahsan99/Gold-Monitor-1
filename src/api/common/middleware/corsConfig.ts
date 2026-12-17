import cors, { CorsOptions } from "cors";
import { RequestHandler } from "express";
import { Logger } from "../../../automation/logs/Logger";

const logger = Logger.getInstance();

function isAllowedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "goldmonitor.org" ||
    host.endsWith(".goldmonitor.org") ||
    host.endsWith(".run.app") ||
    host === "aistudio.google.com" ||
    host.endsWith(".aistudio.google.com")
  );
}

export function createCorsMiddleware(): RequestHandler {
  const rawAllowedOrigins = process.env.CORS_ALLOWED_ORIGINS || "";
  const appUrl = process.env.APP_URL || "";

  const allowedOriginsSet = new Set(
    rawAllowedOrigins
      .split(",")
      .map((o) => o.trim().toLowerCase())
      .filter((o) => Boolean(o) && o !== "*")
  );

  const extraSiteUrls = [appUrl, process.env.URL || "", process.env.DEPLOY_PRIME_URL || ""];
  for (const siteUrl of extraSiteUrls) {
    if (siteUrl && siteUrl !== "MY_APP_URL") {
      try {
        allowedOriginsSet.add(new URL(siteUrl.trim()).origin.toLowerCase());
      } catch {
        // ignore invalid URL placeholder
      }
    }
  }

  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / curl requests without Origin header
      if (!origin) {
        return callback(null, true);
      }

      try {
        const parsed = new URL(origin.trim());
        const normalizedOrigin = parsed.origin.toLowerCase();

        if (allowedOriginsSet.has(normalizedOrigin) || isAllowedHostname(parsed.hostname)) {
          return callback(null, true);
        }
      } catch {
        // Invalid Origin URL
      }

      logger.warn("CORS", `Rejected CORS request from untrusted origin: ${origin}`);
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-API-Key",
      "x-api-key",
      "X-CSRF-Token",
      "X-Signature",
      "x-signature",
      "X-Requested-With",
      "Accept",
    ],
    exposedHeaders: ["X-Total-Count", "X-Request-Id"],
    credentials: true,
    maxAge: 86400,
  };

  return cors(corsOptions);
}
