import crypto from "crypto";
import { Logger } from "../../../automation/logs/Logger";

const logger = Logger.getInstance();

export interface ValidatedEnvConfig {
  port: number;
  nodeEnv: "development" | "production" | "test";
  apiKey: string;
  hmacSecret: string;
  sessionSecret: string;
  adminEmail: string;
  adminPassword: string;
  corsAllowedOrigins: string[];
  bodySizeLimit: string;
}

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
const EPHEMERAL_HMAC_SECRET = crypto.randomBytes(32).toString("hex");

/**
 * Validates and sanitizes environment variables at startup.
 * Never injects hardcoded secret literals; generates ephemeral in-memory secrets when unset.
 */
export function validateEnvironment(): ValidatedEnvConfig {
  const rawNodeEnv = (process.env.NODE_ENV || "development").toLowerCase();
  const nodeEnv =
    rawNodeEnv === "production" || rawNodeEnv === "test"
      ? (rawNodeEnv as "production" | "test")
      : "development";

  const portNum = Number(process.env.PORT) || 3000;
  if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
    throw new Error(`[EnvValidation] Invalid PORT value: ${process.env.PORT}`);
  }

  const apiKey = (process.env.GOLDMONITOR_API_KEY || "").trim();
  const hmacSecret = (process.env.API_HMAC_SECRET || "").trim() || EPHEMERAL_HMAC_SECRET;
  const sessionSecret = (process.env.SESSION_SECRET || "").trim() || EPHEMERAL_SESSION_SECRET;
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim();
  const adminPassword = process.env.ADMIN_PASSWORD || "";

  if (nodeEnv === "production" && !process.env.SESSION_SECRET) {
    logger.warn(
      "EnvValidation",
      "SESSION_SECRET not set in production; using ephemeral per-process session key (tokens reset on restart)."
    );
  }

  const rawCors = process.env.CORS_ALLOWED_ORIGINS || "";
  const corsAllowedOrigins = rawCors
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const bodySizeLimit = (process.env.BODY_SIZE_LIMIT || "2mb").trim();

  logger.info(
    "EnvValidation",
    `Environment validated: NODE_ENV=${nodeEnv}, PORT=${portNum}, BODY_LIMIT=${bodySizeLimit}`
  );

  return {
    port: portNum,
    nodeEnv,
    apiKey,
    hmacSecret,
    sessionSecret,
    adminEmail,
    adminPassword,
    corsAllowedOrigins,
    bodySizeLimit,
  };
}
