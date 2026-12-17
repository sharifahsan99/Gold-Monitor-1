import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Request } from "express";
import { getDataReadCandidates, getWritableDataFilePath, isServerlessRuntime } from "../utils/dataStore";

const AUTH_FILENAME = "admin_auth.json";
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// In-memory revoked token IDs (cleared upon expiry)
const revokedJtis = new Map<string, number>();

interface StoredAdminRecord {
  email: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

export interface AdminTokenPayload {
  sub: string;
  role: "admin";
  jti: string;
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const configured = (process.env.SESSION_SECRET || "").trim();
  if (configured.length >= 16) return configured;
  const hmacFallback = (process.env.API_HMAC_SECRET || "").trim();
  if (hmacFallback.length >= 16) {
    return crypto.createHmac("sha256", "goldmonitor-session-key").update(hmacFallback).digest("hex");
  }
  const apiKeyFallback = (process.env.GOLDMONITOR_API_KEY || "").trim();
  if (apiKeyFallback.length >= 16) {
    return crypto.createHmac("sha256", "goldmonitor-session-key").update(apiKeyFallback).digest("hex");
  }
  const envPass = (process.env.ADMIN_PASSWORD || "").trim();
  if (envPass) {
    const envEmail = (process.env.ADMIN_EMAIL || "admin@goldmonitor.org").trim().toLowerCase();
    const hostScope = (process.env.SITE_ID || process.env.URL || process.env.APP_URL || "goldmonitor.org").trim();
    return crypto
      .createHmac("sha256", `${hostScope}:${envEmail}`)
      .update(envPass)
      .digest("hex");
  }
  return EPHEMERAL_SESSION_SECRET;
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, Buffer.from(saltHex, "hex"), 64).toString("hex");
}

function verifyPasswordScrypt(password: string, saltHex: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), 64);
    const expected = Buffer.from(expectedHashHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password.trim()) return null;
  const email = (process.env.ADMIN_EMAIL || "admin@goldmonitor.org").trim().toLowerCase();
  return { email, password };
}

function readStoredAdminRecord(): StoredAdminRecord | null {
  for (const authPath of getDataReadCandidates(AUTH_FILENAME)) {
    try {
      if (!fs.existsSync(authPath)) continue;
      const raw = fs.readFileSync(authPath, "utf8");
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.email === "string" &&
        typeof parsed.saltHex === "string" &&
        typeof parsed.hashHex === "string"
      ) {
        return parsed as StoredAdminRecord;
      }
    } catch {
      // ignore corrupt or inaccessible auth file
    }
  }
  return null;
}

export function getAuthStatus(): { initialized: boolean; envConfigured: boolean } {
  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    return { initialized: true, envConfigured: true };
  }
  const stored = readStoredAdminRecord();
  return { initialized: Boolean(stored), envConfigured: false };
}

export function setupFirstAdminAccount(
  rawEmail: string,
  rawPassword: string
): { ok: true; email: string; token: string; expiresAt: number } | { ok: false; status: number; message: string } {
  if (getEnvAdminCredentials()) {
    return { ok: false, status: 409, message: "Admin account is configured via environment variables." };
  }
  if (readStoredAdminRecord()) {
    return { ok: false, status: 409, message: "Admin account is already initialized. Please sign in." };
  }

  const email = (rawEmail || "").trim().toLowerCase();
  const password = rawPassword || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, status: 400, message: "Please provide a valid administrator email address." };
  }
  if (password.length < 8) {
    return { ok: false, status: 400, message: "Password must be at least 8 characters long." };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return {
      ok: false,
      status: 400,
      message: "Password must include letters and at least one number or symbol.",
    };
  }

  const authFile = getWritableDataFilePath(AUTH_FILENAME);
  const dataDir = path.dirname(authFile);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const saltHex = crypto.randomBytes(16).toString("hex");
  const hashHex = hashPasswordScrypt(password, saltHex);
  const record: StoredAdminRecord = {
    email,
    saltHex,
    hashHex,
    createdAt: new Date().toISOString(),
  };

  try {
    // 'wx' flag makes initial admin claim atomic against concurrent setup requests
    fs.writeFileSync(authFile, JSON.stringify(record, null, 2), { encoding: "utf8", flag: "wx", mode: 0o600 });
  } catch (err: any) {
    if (err?.code === "EEXIST") {
      return { ok: false, status: 409, message: "Admin account has already been claimed." };
    }
    throw err;
  }

  const { token, expiresAt } = issueAdminSessionToken(email);
  return { ok: true, email, token, expiresAt };
}

export function authenticateAdminLogin(
  rawEmail: string,
  rawPassword: string
): { ok: true; email: string; token: string; expiresAt: number } | { ok: false; status: number; message: string } {
  const email = (rawEmail || "").trim().toLowerCase();
  const password = rawPassword || "";

  if (!email || !password) {
    return { ok: false, status: 400, message: "Email and password are required." };
  }

  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    const emailOk = constantTimeStringEqual(email, envCreds.email);
    const passOk = constantTimeStringEqual(password, envCreds.password);
    if (!emailOk || !passOk) {
      return { ok: false, status: 401, message: "Invalid email or password." };
    }
    const { token, expiresAt } = issueAdminSessionToken(envCreds.email);
    return { ok: true, email: envCreds.email, token, expiresAt };
  }

  const stored = readStoredAdminRecord();
  if (!stored) {
    return {
      ok: false,
      status: 401,
      message: isServerlessRuntime()
        ? "Admin account is not configured on this host. Set ADMIN_EMAIL and ADMIN_PASSWORD in your hosting Environment Variables and redeploy."
        : "Admin account is not initialized yet.",
    };
  }

  const emailOk = constantTimeStringEqual(email, stored.email.toLowerCase());
  const passOk = verifyPasswordScrypt(password, stored.saltHex, stored.hashHex);
  if (!emailOk || !passOk) {
    return { ok: false, status: 401, message: "Invalid email or password." };
  }

  const { token, expiresAt } = issueAdminSessionToken(stored.email);
  return { ok: true, email: stored.email, token, expiresAt };
}

export function issueAdminSessionToken(email: string): { token: string; expiresAt: number } {
  const iat = Date.now();
  const exp = iat + TOKEN_TTL_MS;
  const payload: AdminTokenPayload = {
    sub: email,
    role: "admin",
    jti: crypto.randomUUID(),
    iat,
    exp,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
  return { token: `${payloadB64}.${sigB64}`, expiresAt: exp };
}

export function verifyAdminSessionToken(token: string): AdminTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSigB64 = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");

  const sigBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSigB64, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as AdminTokenPayload;
    if (!payload || payload.role !== "admin" || typeof payload.exp !== "number" || typeof payload.jti !== "string") {
      return null;
    }
    const now = Date.now();
    if (now >= payload.exp) {
      return null;
    }
    if (revokedJtis.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function revokeAdminSessionToken(token: string): void {
  const payload = verifyAdminSessionToken(token);
  if (payload) {
    revokedJtis.set(payload.jti, payload.exp);
  }
  // Prune expired revocations
  const now = Date.now();
  for (const [jti, exp] of revokedJtis.entries()) {
    if (now >= exp) {
      revokedJtis.delete(jti);
    }
  }
}

export function isConfiguredApiKeyValid(candidateKey: string): boolean {
  const configuredKey = (process.env.GOLDMONITOR_API_KEY || "").trim();
  if (configuredKey.length < 16 || !candidateKey) {
    return false;
  }
  return constantTimeStringEqual(candidateKey, configuredKey);
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers["authorization"];
  if (typeof authHeader !== "string") return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function verifyRequestAdminOrApiKey(
  req: Request
): { authenticated: boolean; method: "session" | "api_key" | "none"; email?: string } {
  const bearerToken = extractBearerToken(req);
  if (bearerToken) {
    const session = verifyAdminSessionToken(bearerToken);
    if (session) {
      return { authenticated: true, method: "session", email: session.sub };
    }
    if (isConfiguredApiKeyValid(bearerToken)) {
      return { authenticated: true, method: "api_key", email: "api-key-client" };
    }
  }

  const rawApiKey = req.headers["x-api-key"];
  const apiKeyHeader = typeof rawApiKey === "string" ? rawApiKey.trim() : "";
  if (apiKeyHeader && isConfiguredApiKeyValid(apiKeyHeader)) {
    return { authenticated: true, method: "api_key", email: "api-key-client" };
  }

  return { authenticated: false, method: "none" };
}
