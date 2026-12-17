import express, { Express } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import sanitizeHtml from "sanitize-html";
import { bajusService } from "../services/bajus/service";
import { globalGoldService } from "../services/providers/service";
import { AdminAutomationService } from "../automation/services/AdminAutomationService";
import { v1Router } from "./v1/routes/v1Router";
import { v2Router } from "./v2/v2Router";
import { validateEnvironment, ValidatedEnvConfig } from "./common/config/envValidation";
import { createHelmetMiddleware } from "./common/middleware/helmetConfig";
import { createCorsMiddleware } from "./common/middleware/corsConfig";
import { secureRequestLogger } from "./common/middleware/secureLogger";
import { centralizedPayloadValidator, jsonBodyErrorHandler } from "./common/middleware/requestValidation";
import { requireApiAuth } from "./common/middleware/authMiddleware";
import { authRateLimiter, writeRateLimiter, rateLimiterMiddleware } from "./common/middleware/rateLimiter";
import {
  getAuthStatus,
  setupFirstAdminAccount,
  authenticateAdminLogin,
  extractBearerToken,
  revokeAdminSessionToken,
  verifyRequestAdminOrApiKey,
} from "./common/middleware/adminAuth";
import { globalErrorHandler, notFoundHandler } from "./common/middleware/errorHandler";
import { generateNewsSitemap } from "../services/sitemapGenerator";
import {
  isServerlessRuntime,
  readJsonData,
  writeJsonData,
  resolveNewsAssetsDir,
} from "./common/utils/dataStore";

export interface RedirectRule {
  id: string;
  sourcePath: string;
  targetUrl: string;
  statusCode: 301 | 302 | 410;
  enabled: boolean;
  matchTrailingSlash: boolean;
  note?: string;
  hits: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAppInstance {
  app: Express;
  envConfig: ValidatedEnvConfig;
  getNewsStore: () => any[];
  getGlobalRatesStore: () => any;
  getRedirectsStore: () => RedirectRule[];
  recordRedirectHit: (rule: RedirectRule) => void;
  sanitizeServerArticleHtml: (rawHtml: string) => string;
}

export function sanitizeServerArticleHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") return "";
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "br", "hr", "div", "span",
      "strong", "b", "em", "i", "u", "s", "sub", "sup",
      "blockquote", "pre", "code",
      "ul", "ol", "li",
      "a", "img", "figure", "figcaption",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel", "class"],
      img: ["src", "alt", "title", "class", "width", "height"],
      figure: ["class"],
      figcaption: ["class"],
      table: ["class"],
      th: ["class", "colspan", "rowspan", "scope"],
      td: ["class", "colspan", "rowspan"],
      tr: ["class"],
      div: ["class", "style"],
      span: ["class", "style"],
      p: ["class", "style"],
      h1: ["class", "style"],
      h2: ["class", "style"],
      h3: ["class", "style"],
      h4: ["class", "style"],
      blockquote: ["class"],
      ul: ["class"],
      ol: ["class"],
      li: ["class"],
    },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify)$/],
        "font-weight": [/^(normal|bold|600|700|800)$/],
        "font-style": [/^(normal|italic)$/],
        "text-decoration": [/^(none|underline|line-through)$/],
      },
    },
    allowedSchemes: ["http", "https", "data"],
    allowedSchemesByTag: {
      a: ["http", "https"],
      img: ["http", "https", "data"],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = (attribs.href || "").trim();
        const safeHref =
          href.startsWith("/") && !href.startsWith("//")
            ? href
            : /^https?:\/\//i.test(href)
            ? href
            : "#";
        return {
          tagName,
          attribs: {
            ...attribs,
            href: safeHref,
            rel: attribs.target === "_blank" ? "noopener noreferrer" : attribs.rel || "",
          },
        };
      },
      img: (tagName, attribs) => {
        const src = (attribs.src || "").trim();
        if (src.toLowerCase().startsWith("data:") && !/^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(src)) {
          return { tagName: "span", attribs: {}, text: "" };
        }
        if (!src.startsWith("/") && !/^https?:\/\//i.test(src) && !src.toLowerCase().startsWith("data:image/")) {
          return { tagName: "span", attribs: {}, text: "" };
        }
        return { tagName, attribs };
      },
    },
  });
}

function stripPlainTextTags(value: unknown, maxLen: number = 500): string {
  if (typeof value !== "string") return "";
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim().slice(0, maxLen);
}

function isSafeMediaUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return /^data:image\/(webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  }
}

export function createApiApp(options: { attachTerminalHandlers?: boolean } = {}): ApiAppInstance {
  const envConfig = validateEnvironment();
  const app = express();
  const serverless = isServerlessRuntime();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware());
  app.use(secureRequestLogger);

  // Normalize Netlify Function base path (/.netlify/functions/api/* -> /api/*)
  app.use((req, _res, next) => {
    if (req.url.startsWith("/.netlify/functions/api")) {
      const rest = req.url.slice("/.netlify/functions/api".length);
      req.url = "/api" + (rest.startsWith("/") || rest === "" ? rest : `/${rest}`);
    }
    next();
  });

  const newsJsonParser = express.json({ limit: "15mb" });
  const defaultJsonParser = express.json({ limit: envConfig.bodySizeLimit });
  app.use((req, res, next) => {
    if (req.path.startsWith("/api/news")) {
      return newsJsonParser(req, res, next);
    }
    return defaultJsonParser(req, res, next);
  });
  app.use(express.urlencoded({ extended: true, limit: envConfig.bodySizeLimit }));
  app.use(jsonBodyErrorHandler);
  app.use(centralizedPayloadValidator);
  app.use("/api", rateLimiterMiddleware);

  const NEWS_ASSETS_DIR = resolveNewsAssetsDir();
  app.use(
    "/assets/news",
    express.static(NEWS_ASSETS_DIR, {
      maxAge: "7d",
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );

  // Admin Authentication & First-Run Claim Endpoints
  app.get("/api/auth/status", (req, res) => {
    const status = getAuthStatus();
    const sessionCheck = verifyRequestAdminOrApiKey(req);
    res.json({
      ...status,
      authenticated: sessionCheck.authenticated,
      user: sessionCheck.authenticated ? { email: sessionCheck.email } : null,
    });
  });

  app.post("/api/auth/setup", authRateLimiter, (req, res) => {
    const { email, password } = req.body || {};
    const result = setupFirstAdminAccount(String(email || ""), String(password || ""));
    if (result.ok === false) {
      return res.status(result.status).json({ success: false, message: result.message });
    }
    return res.status(201).json({
      success: true,
      email: result.email,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.post("/api/auth/login", authRateLimiter, (req, res) => {
    const { email, password } = req.body || {};
    const result = authenticateAdminLogin(String(email || ""), String(password || ""));
    if (result.ok === false) {
      return res.status(result.status).json({ success: false, message: result.message });
    }
    return res.json({
      success: true,
      email: result.email,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.get("/api/auth/me", requireApiAuth, (req, res) => {
    res.json({
      authenticated: true,
      user: (req as any).adminUser,
    });
  });

  app.post("/api/auth/logout", requireApiAuth, (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      revokeAdminSessionToken(token);
    }
    res.json({ success: true });
  });

  // Public REST API Layers
  app.use("/api/v1", v1Router);
  app.use("/api/v2", v2Router);

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "GoldMonitor Global Engine",
      env: envConfig.nodeEnv,
      serverless,
      timestamp: new Date().toISOString(),
    });
  });

  // BAJUS Automation REST API Endpoints
  app.get("/api/bajus/latest", (_req, res) => {
    res.json(bajusService.getLatestData());
  });

  app.get("/api/bajus/history", (_req, res) => {
    res.json(bajusService.getPriceHistory());
  });

  app.get("/api/bajus/logs", (req, res) => {
    const limit = Number(req.query.limit) || 50;
    res.json(bajusService.getSyncLogs(limit));
  });

  app.get("/api/bajus/status", (_req, res) => {
    res.json(bajusService.getSchedulerStatus());
  });

  app.post("/api/bajus/sync", writeRateLimiter, requireApiAuth, async (_req, res, next) => {
    try {
      const result = await bajusService.triggerManualSync();
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // Global Multi-Country Gold Provider REST API Endpoints
  app.get("/api/gold/latest", (req, res) => {
    const country = req.query.country as string;
    if (country) {
      const data = globalGoldService.getCountryData(country);
      if (!data) {
        return res.status(404).json({ error: `Country provider not found for ${country}` });
      }
      return res.json(data);
    }
    res.json(globalGoldService.getAllCountriesData());
  });

  app.get("/api/gold/statuses", (_req, res) => {
    res.json(globalGoldService.getStatuses());
  });

  app.get("/api/gold/logs", (req, res) => {
    const limit = Number(req.query.limit) || 50;
    const country = req.query.country as string;
    res.json(globalGoldService.getSyncLogs(limit, country));
  });

  app.get("/api/gold/history", (req, res) => {
    const country = req.query.country as string;
    res.json(globalGoldService.getPriceHistory(country));
  });

  app.post("/api/gold/sync", writeRateLimiter, requireApiAuth, async (req, res, next) => {
    try {
      const country = req.body.countryCode as string;
      const result = await globalGoldService.triggerManualSync(country);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/gold/auto-update", (_req, res) => {
    res.json({
      enabled: globalGoldService.isAutoUpdateEnabled(),
      intervalMinutes: globalGoldService.getIntervalMinutes(),
      nextCheckIso: globalGoldService.getNextCheckIso(),
    });
  });

  app.post("/api/gold/auto-update", writeRateLimiter, requireApiAuth, (req, res) => {
    const { enabled, intervalMinutes } = req.body || {};
    if (typeof enabled === "boolean") {
      globalGoldService.setAutoUpdate(enabled);
    }
    if (typeof intervalMinutes === "number" && intervalMinutes > 0 && intervalMinutes <= 1440) {
      globalGoldService.setIntervalMinutes(intervalMinutes);
    }
    res.json({
      success: true,
      enabled: globalGoldService.isAutoUpdateEnabled(),
      intervalMinutes: globalGoldService.getIntervalMinutes(),
      nextCheckIso: globalGoldService.getNextCheckIso(),
    });
  });

  // Admin Control Center API Endpoints (Strictly Authenticated)
  const adminService = AdminAutomationService.getInstance();

  app.get("/api/admin/csrf", requireApiAuth, (_req, res) => {
    res.json({ csrfToken: adminService.getCsrfToken() });
  });

  app.get("/api/admin/metrics", requireApiAuth, (_req, res) => {
    res.json(adminService.getDashboardMetrics());
  });

  app.get("/api/admin/providers", requireApiAuth, (_req, res) => {
    res.json(adminService.getProviderDetails());
  });

  app.post("/api/admin/sync", writeRateLimiter, requireApiAuth, async (req, res, next) => {
    try {
      const { countryCode } = req.body || {};
      const result = await adminService.triggerManualSync(countryCode);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/admin/provider/toggle", writeRateLimiter, requireApiAuth, (req, res) => {
    const { countryCode, disabled } = req.body || {};
    adminService.toggleProviderState(countryCode, Boolean(disabled));
    res.json({ success: true, countryCode, disabled: Boolean(disabled) });
  });

  app.post("/api/admin/settings", writeRateLimiter, requireApiAuth, (req, res) => {
    const { intervalMinutes, timeoutMs, maxConcurrent } = req.body || {};
    adminService.updateSchedulerSettings(intervalMinutes, timeoutMs, maxConcurrent);
    res.json({ success: true, intervalMinutes });
  });

  app.post("/api/admin/clear-cache", writeRateLimiter, requireApiAuth, (_req, res) => {
    const result = adminService.clearAllCaches();
    res.json(result);
  });

  app.post("/api/admin/validate", writeRateLimiter, requireApiAuth, (_req, res) => {
    const result = adminService.runValidationChecks();
    res.json(result);
  });

  app.get("/api/admin/logs", requireApiAuth, (req, res) => {
    const limit = Number(req.query.limit) || 50;
    const country = req.query.country as string;
    const level = req.query.level as string;
    const search = req.query.search as string;
    res.json(adminService.getLogs(limit, country, level, search));
  });

  app.get("/api/admin/history", requireApiAuth, (req, res) => {
    const country = req.query.country as any;
    const limit = Number(req.query.limit) || 30;
    res.json(adminService.getPriceHistory(country, limit));
  });

  app.get("/api/admin/notifications", requireApiAuth, (_req, res) => {
    res.json(adminService.getNotificationChannels());
  });

  app.post("/api/admin/notifications/toggle", writeRateLimiter, requireApiAuth, (req, res) => {
    const { id, enabled } = req.body || {};
    adminService.toggleNotificationChannel(id, Boolean(enabled));
    res.json({ success: true, id, enabled: Boolean(enabled) });
  });

  // Persistent Disk-Backed Global Gold Rates Storage
  const RATES_FILE = "global_rates_ledger.json";
  const US_HISTORY_FILE = "us_history_log.json";
  const COUNTRY_HISTORY_FILE = "country_history_log.json";

  let globalRatesStore: any = readJsonData<any>(RATES_FILE, null);
  let usHistoryLogStore: Record<string, number> = readJsonData<Record<string, number>>(US_HISTORY_FILE, {});
  let countryHistoryLogStore: Record<string, Record<string, number>> = readJsonData<Record<string, Record<string, number>>>(
    COUNTRY_HISTORY_FILE,
    {}
  );
  if (Object.keys(usHistoryLogStore).length > 0) {
    countryHistoryLogStore.US = { ...usHistoryLogStore, ...(countryHistoryLogStore.US || {}) };
  }

  function getCountryDateIsoServer(codeInput: string, dateInput: Date = new Date()): string {
    const tzMap: Record<string, string> = {
      US: "America/New_York",
      BD: "Asia/Dhaka",
      IN: "Asia/Kolkata",
      AE: "Asia/Dubai",
      SA: "Asia/Riyadh",
      GB: "Europe/London",
      CA: "America/Toronto",
      AU: "Australia/Sydney",
      SG: "Asia/Singapore",
      MY: "Asia/Kuala_Lumpur",
      PK: "Asia/Karachi",
      JP: "Asia/Tokyo",
      DE: "Europe/Berlin",
      QA: "Asia/Qatar",
      KW: "Asia/Kuwait",
      OM: "Asia/Muscat",
      BH: "Asia/Bahrain",
      TR: "Europe/Istanbul",
      TH: "Asia/Bangkok",
    };
    const tz = tzMap[(codeInput || "US").toUpperCase()] || "UTC";
    try {
      const formatted = new Intl.DateTimeFormat("en-CA", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(dateInput);
      if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
        return formatted;
      }
    } catch {
      // fallback
    }
    return dateInput.toISOString().split("T")[0];
  }

  app.get("/api/gold/rates", (_req, res) => {
    res.json({
      success: true,
      rates: globalRatesStore || {},
      usHistoryLog: usHistoryLogStore || {},
      countryHistoryLog: countryHistoryLogStore || {},
      timestamp: new Date().toISOString(),
    });
  });

  app.post("/api/gold/sync-ledger", writeRateLimiter, requireApiAuth, (req, res) => {
    try {
      const { globalRates, bdRates, inRates, usHistoryLog, countryHistoryLog } = req.body || {};
      if (!globalRatesStore) globalRatesStore = {};
      if (globalRates && typeof globalRates === "object") {
        globalRatesStore = { ...globalRatesStore, ...globalRates };
      }
      if (bdRates && typeof bdRates === "object") {
        const bdNormalizedRates =
          bdRates.rates && typeof bdRates.rates["22k"] === "object"
            ? {
                ...(globalRatesStore.BD?.rates || {}),
                "24k": bdRates.rates["24k"]?.pricePerGram ?? globalRatesStore.BD?.rates?.["24k"],
                "22k": bdRates.rates["22k"]?.pricePerGram ?? globalRatesStore.BD?.rates?.["22k"],
                "21k": bdRates.rates["21k"]?.pricePerGram ?? globalRatesStore.BD?.rates?.["21k"],
                "18k": bdRates.rates["18k"]?.pricePerGram ?? globalRatesStore.BD?.rates?.["18k"],
                silver: bdRates.rates.silver?.pricePerGram ?? globalRatesStore.BD?.rates?.silver,
              }
            : { ...(globalRatesStore.BD?.rates || {}), ...(bdRates.rates || {}) };
        globalRatesStore.BD = {
          ...(globalRatesStore.BD || {}),
          ...bdRates,
          rates: bdNormalizedRates,
        };
      }
      if (inRates && typeof inRates === "object") {
        const inNormalizedRates =
          inRates.rates && typeof inRates.rates["24k"] === "object"
            ? {
                ...(globalRatesStore.IN?.rates || {}),
                "24k": inRates.rates["24k"]?.pricePerGram ?? globalRatesStore.IN?.rates?.["24k"],
                "22k": inRates.rates["22k"]?.pricePerGram ?? globalRatesStore.IN?.rates?.["22k"],
                "18k": inRates.rates["18k"]?.pricePerGram ?? globalRatesStore.IN?.rates?.["18k"],
                silver: inRates.rates.silver?.pricePerGram ?? globalRatesStore.IN?.rates?.silver,
              }
            : { ...(globalRatesStore.IN?.rates || {}), ...(inRates.rates || {}) };
        globalRatesStore.IN = {
          ...(globalRatesStore.IN || {}),
          ...inRates,
          rates: inNormalizedRates,
        };
      }
      writeJsonData(RATES_FILE, globalRatesStore);

      let historyChanged = false;
      if (countryHistoryLog && typeof countryHistoryLog === "object") {
        for (const [rawCode, entries] of Object.entries(countryHistoryLog)) {
          if (entries && typeof entries === "object") {
            const cCode = rawCode.toUpperCase();
            countryHistoryLogStore[cCode] = {
              ...(countryHistoryLogStore[cCode] || {}),
              ...(entries as Record<string, number>),
            };
            historyChanged = true;
          }
        }
      }

      if (usHistoryLog && typeof usHistoryLog === "object") {
        usHistoryLogStore = { ...usHistoryLogStore, ...usHistoryLog };
        countryHistoryLogStore.US = { ...(countryHistoryLogStore.US || {}), ...usHistoryLogStore };
        writeJsonData(US_HISTORY_FILE, usHistoryLogStore);
        historyChanged = true;
      } else if (countryHistoryLogStore.US) {
        usHistoryLogStore = { ...usHistoryLogStore, ...countryHistoryLogStore.US };
        writeJsonData(US_HISTORY_FILE, usHistoryLogStore);
      }

      if (historyChanged) {
        writeJsonData(COUNTRY_HISTORY_FILE, countryHistoryLogStore);
      }

      res.json({ success: true, updatedCount: Object.keys(globalRatesStore).length });
    } catch {
      res.status(500).json({ success: false, message: "Sync failed" });
    }
  });

  app.post("/api/gold/manual-update", writeRateLimiter, requireApiAuth, (req, res) => {
    try {
      const { countryCode, rates, customSource } = req.body || {};
      const code = typeof countryCode === "string" ? countryCode.trim().toUpperCase() : "";
      if (!code || !/^[A-Z]{2,5}$/.test(code) || !rates || typeof rates !== "object") {
        return res.status(400).json({ success: false, message: "Invalid manual-update payload" });
      }
      for (const [k, v] of Object.entries(rates)) {
        if (["24k", "22k", "21k", "18k", "silver"].includes(k) && (typeof v !== "number" || v <= 0 || v > 10_000_000)) {
          return res.status(400).json({ success: false, message: `Invalid rate bound for ${k}` });
        }
      }
      if (!globalRatesStore) globalRatesStore = {};
      const existing = globalRatesStore[code] || {};
      const prev24k = Number(existing?.rates?.["24k"] || 0);
      const new24k =
        typeof rates["24k"] === "number" && rates["24k"] > 0
          ? rates["24k"]
          : typeof rates["22k"] === "number" && rates["22k"] > 0
          ? Number((rates["22k"] * (24 / 22)).toFixed(2))
          : 0;

      const diff = prev24k > 0 && new24k > 0 ? new24k - prev24k : 0;
      const hasChange = prev24k > 0 && new24k > 0 && Math.abs(diff) >= 0.0001;
      const computedIsUp = hasChange ? diff >= 0 : existing?.rates?.isUp ?? true;
      const computedPct = hasChange
        ? `${diff >= 0 ? "+" : "-"}${((Math.abs(diff) / prev24k) * 100).toFixed(2)}%`
        : existing?.rates?.changePct || "+0.27%";

      globalRatesStore[code] = {
        ...existing,
        code,
        autoUpdateEnabled: false,
        source: customSource || "Admin Manual Override",
        rates: {
          ...(existing.rates || {}),
          ...rates,
          changePct: rates.changePct || computedPct,
          isUp: rates.isUp !== undefined ? rates.isUp : computedIsUp,
        },
      };
      writeJsonData(RATES_FILE, globalRatesStore);

      if (new24k > 0) {
        const now = new Date();
        const todayIso = getCountryDateIsoServer(code, now);
        const yesterdayIso = getCountryDateIsoServer(code, new Date(now.getTime() - 86400000));
        const existingHist = { ...(countryHistoryLogStore[code] || {}) };
        const hasPriorEntry = Object.keys(existingHist).some((iso) => iso < todayIso);
        if (!hasPriorEntry && prev24k > 0 && Math.abs(prev24k - new24k) >= 0.01) {
          existingHist[yesterdayIso] = Number(prev24k.toFixed(2));
        }
        existingHist[todayIso] = Number(new24k.toFixed(2));
        countryHistoryLogStore[code] = existingHist;
        writeJsonData(COUNTRY_HISTORY_FILE, countryHistoryLogStore);

        if (code === "US") {
          usHistoryLogStore = { ...usHistoryLogStore, ...existingHist };
          writeJsonData(US_HISTORY_FILE, usHistoryLogStore);
        }
      }

      let providerResult: any = null;
      try {
        providerResult = globalGoldService.saveManualRates(code, rates, customSource);
      } catch {
        // non-fatal
      }

      res.json({
        success: true,
        code,
        countryHistoryLog: countryHistoryLogStore[code] || {},
        result: providerResult,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err?.message || "Manual update failed" });
    }
  });

  // News Management REST API & Persistence
  const NEWS_FILE = "news_articles.json";

  function persistInlineDataImage(dataUri: string, slugHint: string): string {
    const match = dataUri.match(/^data:image\/(webp|png|jpeg|jpg|gif);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return "";
    if (serverless) {
      // In serverless read-only deployments, retain validated raster base64 URI so images persist without local disk
      return dataUri;
    }
    try {
      const rawExt = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
      const buf = Buffer.from(match[2], "base64");
      if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
        return "";
      }
      const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 8);
      const safeSlug =
        (slugHint || "news-image")
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 60) || "news-image";
      const fileName = `${safeSlug}-${hash}.${rawExt}`;
      const baseNewsDir = path.resolve(NEWS_ASSETS_DIR);
      const destPath = path.resolve(baseNewsDir, fileName);
      if (!destPath.startsWith(baseNewsDir + path.sep)) {
        return "";
      }
      if (!fs.existsSync(destPath)) {
        fs.writeFileSync(destPath, buf);
      }
      const distNewsDir = path.resolve(process.cwd(), "dist", "assets", "news");
      if (fs.existsSync(path.join(process.cwd(), "dist"))) {
        if (!fs.existsSync(distNewsDir)) fs.mkdirSync(distNewsDir, { recursive: true });
        const distDest = path.resolve(distNewsDir, fileName);
        if (distDest.startsWith(distNewsDir + path.sep) && !fs.existsSync(distDest)) {
          fs.writeFileSync(distDest, buf);
        }
      }
      return `/assets/news/${fileName}`;
    } catch {
      return "";
    }
  }

  function sanitizeAndExtractArticle(art: any): any {
    if (!art || typeof art !== "object") return art;
    const cleanTitle = stripPlainTextTags(art.title || "Gold Market News", 300) || "Gold Market News";
    const cleanExcerpt = stripPlainTextTags(art.excerpt || cleanTitle, 600);
    const cleanAuthor = stripPlainTextTags(art.author || "GoldMonitor Editorial", 120) || "GoldMonitor Editorial";
    const rawSlug = art.seo?.slug || art.slug || cleanTitle;
    const cleanSlug =
      rawSlug
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "") ||
      art.id ||
      `news-${Date.now()}`;

    let cleanImageUrl = typeof art.imageUrl === "string" ? art.imageUrl.trim() : "";
    if (cleanImageUrl.startsWith("data:image/")) {
      cleanImageUrl = persistInlineDataImage(cleanImageUrl, cleanSlug);
    } else if (!isSafeMediaUrl(cleanImageUrl)) {
      cleanImageUrl = "";
    }

    let rawContent = typeof art.content === "string" ? art.content : "";
    if (rawContent.includes("data:image/")) {
      let imgIdx = 0;
      rawContent = rawContent.replace(/data:image\/(?:webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+/gi, (m) => {
        imgIdx++;
        return persistInlineDataImage(m, `${cleanSlug}-inline-${imgIdx}`);
      });
    }
    const cleanContent = sanitizeServerArticleHtml(rawContent);

    const cleanRevisions = Array.isArray(art.revisions)
      ? art.revisions.slice(0, 5).map((rev: any) => ({
          ...rev,
          content:
            typeof rev?.content === "string"
              ? sanitizeServerArticleHtml(
                  rev.content.replace(/data:image\/(?:webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+/gi, cleanImageUrl || "")
                )
              : "",
        }))
      : [];

    const existingSeo = art.seo && typeof art.seo === "object" ? art.seo : {};
    return {
      ...art,
      title: cleanTitle,
      excerpt: cleanExcerpt,
      author: cleanAuthor,
      status: art.status || "published",
      slug: cleanSlug,
      imageUrl: cleanImageUrl,
      content: cleanContent,
      revisions: cleanRevisions,
      seo: {
        ...existingSeo,
        seoTitle: stripPlainTextTags(existingSeo.seoTitle || cleanTitle, 200) || cleanTitle,
        metaDescription: stripPlainTextTags(existingSeo.metaDescription || cleanExcerpt, 400) || cleanExcerpt,
        slug: cleanSlug,
        canonicalUrl: `https://goldmonitor.org/news/${cleanSlug}`,
        indexContent: existingSeo.indexContent !== false,
      },
    };
  }

  function loadNewsFromDisk(): any[] {
    const parsed = readJsonData<any[]>(NEWS_FILE, []);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((a: any) => sanitizeAndExtractArticle(a));
    }
    return [];
  }

  function saveNewsToDisk(articles: any[]): void {
    writeJsonData(NEWS_FILE, articles);
    if (!serverless) {
      try {
        const staticNewsSitemapPath = path.join(process.cwd(), "public", "news-sitemap.xml");
        fs.writeFileSync(staticNewsSitemapPath, generateNewsSitemap(articles), "utf-8");
      } catch {
        // ignore if public folder read-only
      }
    }
  }

  let newsStore: any[] = loadNewsFromDisk();
  if (!serverless) {
    try {
      fs.writeFileSync(path.join(process.cwd(), "public", "news-sitemap.xml"), generateNewsSitemap(newsStore), "utf-8");
    } catch {
      // ignore
    }
  }

  app.get("/api/news", (req, res) => {
    res.setHeader("Cache-Control", "no-cache, must-revalidate");
    const includeAll = req.query.all === "true" || req.query.status === "all";
    if (includeAll) {
      const auth = verifyRequestAdminOrApiKey(req);
      if (!auth.authenticated) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: administrator authentication required to view unpublished articles.",
        });
      }
      return res.json(newsStore);
    }
    const publishedOnly = newsStore.filter((n: any) => n && n.status === "published");
    res.json(publishedOnly);
  });

  app.post("/api/news/sync", writeRateLimiter, requireApiAuth, (req, res) => {
    try {
      const { articles } = req.body || {};
      if (Array.isArray(articles)) {
        newsStore = articles.map((a: any) => sanitizeAndExtractArticle(a));
        saveNewsToDisk(newsStore);
      }
      res.json({ success: true, count: newsStore.length, articles: newsStore });
    } catch {
      res.status(500).json({ success: false, message: "Sync failed" });
    }
  });

  app.post("/api/news", writeRateLimiter, requireApiAuth, (req, res) => {
    const article = req.body || {};
    const rawNewArticle = {
      id: article.id || `art-${Date.now()}`,
      status: article.status || "published",
      views: article.views ?? 1,
      date: article.date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      updatedAt: article.updatedAt || new Date().toISOString(),
      ...article,
    };
    const newArticle = sanitizeAndExtractArticle(rawNewArticle);
    const idx = newsStore.findIndex((n) => n.id === newArticle.id || (n.slug && n.slug === newArticle.slug));
    if (idx !== -1) {
      newsStore[idx] = newArticle;
    } else {
      newsStore.unshift(newArticle);
    }
    saveNewsToDisk(newsStore);
    res.json({ success: true, article: newArticle });
  });

  app.put("/api/news/:id", writeRateLimiter, requireApiAuth, (req, res) => {
    const { id } = req.params;
    const updateData = req.body || {};
    const index = newsStore.findIndex((n) => n.id === id || n.slug === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: "News article not found" });
    }
    newsStore[index] = sanitizeAndExtractArticle({
      ...newsStore[index],
      ...updateData,
      status: updateData.status || newsStore[index].status || "published",
    });
    saveNewsToDisk(newsStore);
    res.json({ success: true, article: newsStore[index] });
  });

  app.delete("/api/news/:id", writeRateLimiter, requireApiAuth, (req, res) => {
    const { id } = req.params;
    newsStore = newsStore.filter((n) => n.id !== id && n.slug !== id);
    saveNewsToDisk(newsStore);
    res.json({ success: true, id });
  });

  // Persistent URL Redirect Manager (301 Permanent, 302 Temporary, 410 Gone)
  const REDIRECTS_FILE = "redirects_rules.json";
  const RESERVED_REDIRECT_PREFIXES = [
    "/api",
    "/assets",
    "/login",
    "/dashboard",
    "/analytics",
    "/mobile",
    "/automation",
    "/price-manager",
    "/manual-price",
    "/sitemap.xml",
    "/page-sitemap.xml",
    "/country-sitemap.xml",
    "/news-sitemap.xml",
    "/image-sitemap.xml",
    "/robots.txt",
  ];

  function normalizeRedirectSourcePath(input: string): string {
    let raw = String(input || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) {
      try {
        raw = new URL(raw).pathname;
      } catch {
        return "";
      }
    }
    raw = raw.split("?")[0].split("#")[0].trim().toLowerCase();
    if (!raw.startsWith("/")) raw = "/" + raw;
    raw = raw.replace(/\/{2,}/g, "/");
    if (raw.length > 1) {
      raw = raw.replace(/\/+$/, "");
    }
    return raw;
  }

  function validateRedirectTargetUrl(input: string, statusCode: number): { valid: boolean; normalized: string; error?: string } {
    if (statusCode === 410) {
      return { valid: true, normalized: "" };
    }
    const raw = String(input || "").trim();
    if (!raw) {
      return { valid: false, normalized: "", error: "Target URL is required for 301/302 redirects." };
    }
    if (/^(javascript|data|vbscript):/i.test(raw)) {
      return { valid: false, normalized: "", error: "Unsafe URL protocol is not allowed." };
    }
    if (raw.startsWith("/")) {
      if (raw.startsWith("//")) {
        return { valid: false, normalized: "", error: "Protocol-relative target URLs (//) are not allowed." };
      }
      return { valid: true, normalized: raw };
    }
    if (/^https?:\/\//i.test(raw)) {
      try {
        const parsed = new URL(raw);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          return { valid: true, normalized: raw };
        }
      } catch {
        return { valid: false, normalized: "", error: "Invalid external target URL." };
      }
    }
    if (/^[a-z0-9\-_\/]+$/i.test(raw)) {
      return { valid: true, normalized: `/${raw.replace(/^\/+/, "")}` };
    }
    return { valid: false, normalized: "", error: "Target URL must start with '/' or 'https://'." };
  }

  function isReservedSourcePath(normPath: string): boolean {
    if (!normPath || normPath === "/") return true;
    return RESERVED_REDIRECT_PREFIXES.some((prefix) => normPath === prefix || normPath.startsWith(`${prefix}/`));
  }

  function getDefaultRedirectRules(): RedirectRule[] {
    const now = new Date().toISOString();
    return [
      {
        id: "redir-default-gold-news",
        sourcePath: "/gold-news",
        targetUrl: "/news",
        statusCode: 301,
        enabled: true,
        matchTrailingSlash: true,
        note: "Consolidate legacy /gold-news/ to canonical /news",
        hits: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "redir-default-gold-calculator",
        sourcePath: "/gold-calculator",
        targetUrl: "/calculator",
        statusCode: 301,
        enabled: true,
        matchTrailingSlash: true,
        note: "Legacy calculator URL redirect",
        hits: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "redir-default-uk-gold-price",
        sourcePath: "/uk-gold-price",
        targetUrl: "/united-kingdom-gold-price",
        statusCode: 301,
        enabled: true,
        matchTrailingSlash: true,
        note: "Legacy UK slug to canonical united-kingdom-gold-price",
        hits: 0,
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  function loadRedirects(): RedirectRule[] {
    const parsed = readJsonData<RedirectRule[]>(REDIRECTS_FILE, []);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((r) => r && typeof r.sourcePath === "string");
    }
    const defaults = getDefaultRedirectRules();
    writeJsonData(REDIRECTS_FILE, defaults);
    return defaults;
  }

  let redirectsStore: RedirectRule[] = loadRedirects();
  let redirectHitsFlushTimer: NodeJS.Timeout | null = null;

  function recordRedirectHit(rule: RedirectRule) {
    rule.hits = (rule.hits || 0) + 1;
    if (serverless || redirectHitsFlushTimer) return;
    redirectHitsFlushTimer = setTimeout(() => {
      redirectHitsFlushTimer = null;
      writeJsonData(REDIRECTS_FILE, redirectsStore);
    }, 3000);
  }

  app.get("/api/redirects/active", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache, must-revalidate");
    const active = redirectsStore
      .filter((r) => r.enabled)
      .map((r) => ({
        sourcePath: r.sourcePath,
        targetUrl: r.targetUrl,
        statusCode: r.statusCode,
        matchTrailingSlash: r.matchTrailingSlash,
      }));
    res.json({ success: true, rules: active });
  });

  app.get("/api/admin/redirects", requireApiAuth, (_req, res) => {
    res.json({ success: true, rules: redirectsStore });
  });

  app.post("/api/admin/redirects", writeRateLimiter, requireApiAuth, (req, res) => {
    const body = req.body || {};
    const statusNum = Number(body.statusCode);
    const statusCode: 301 | 302 | 410 = statusNum === 302 ? 302 : statusNum === 410 ? 410 : 301;
    const sourcePath = normalizeRedirectSourcePath(body.sourcePath || "");
    if (!sourcePath) {
      return res.status(400).json({ success: false, message: "Source path is required (e.g., /old-page)." });
    }
    if (isReservedSourcePath(sourcePath)) {
      return res.status(400).json({ success: false, message: `Path '${sourcePath}' is a protected system route and cannot be redirected.` });
    }

    const targetCheck = validateRedirectTargetUrl(body.targetUrl || "", statusCode);
    if (!targetCheck.valid) {
      return res.status(400).json({ success: false, message: targetCheck.error || "Invalid target URL." });
    }

    if (statusCode !== 410) {
      const targetNorm = normalizeRedirectSourcePath(targetCheck.normalized);
      if (targetNorm && targetNorm === sourcePath) {
        return res.status(400).json({ success: false, message: "Redirect loop detected: Source path and Target URL cannot be identical." });
      }
      const reverseRule = redirectsStore.find(
        (r) => r.enabled && r.statusCode !== 410 && r.sourcePath === targetNorm && normalizeRedirectSourcePath(r.targetUrl) === sourcePath
      );
      if (reverseRule) {
        return res.status(400).json({ success: false, message: `Redirect loop detected with existing rule (${reverseRule.sourcePath} → ${reverseRule.targetUrl}).` });
      }
    }

    const duplicate = redirectsStore.find((r) => r.sourcePath === sourcePath);
    if (duplicate) {
      return res.status(409).json({ success: false, message: `A rule for '${sourcePath}' already exists. Edit the existing rule instead.` });
    }

    const now = new Date().toISOString();
    const newRule: RedirectRule = {
      id: `redir-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sourcePath,
      targetUrl: targetCheck.normalized,
      statusCode,
      enabled: body.enabled !== false,
      matchTrailingSlash: body.matchTrailingSlash !== false,
      note: stripPlainTextTags(body.note || "", 200),
      hits: 0,
      createdAt: now,
      updatedAt: now,
    };

    redirectsStore.unshift(newRule);
    writeJsonData(REDIRECTS_FILE, redirectsStore);
    return res.status(201).json({ success: true, rule: newRule, rules: redirectsStore });
  });

  app.put("/api/admin/redirects/:id", writeRateLimiter, requireApiAuth, (req, res) => {
    const { id } = req.params;
    const idx = redirectsStore.findIndex((r) => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Redirect rule not found." });
    }

    const existing = redirectsStore[idx];
    const body = req.body || {};
    const statusNum = body.statusCode !== undefined ? Number(body.statusCode) : existing.statusCode;
    const statusCode: 301 | 302 | 410 = statusNum === 302 ? 302 : statusNum === 410 ? 410 : 301;
    const sourcePath = body.sourcePath !== undefined ? normalizeRedirectSourcePath(body.sourcePath) : existing.sourcePath;

    if (!sourcePath || isReservedSourcePath(sourcePath)) {
      return res.status(400).json({ success: false, message: `Source path '${sourcePath || ""}' is invalid or protected.` });
    }

    const rawTarget = body.targetUrl !== undefined ? body.targetUrl : existing.targetUrl;
    const targetCheck = validateRedirectTargetUrl(rawTarget, statusCode);
    if (!targetCheck.valid) {
      return res.status(400).json({ success: false, message: targetCheck.error || "Invalid target URL." });
    }

    if (statusCode !== 410) {
      const targetNorm = normalizeRedirectSourcePath(targetCheck.normalized);
      if (targetNorm && targetNorm === sourcePath) {
        return res.status(400).json({ success: false, message: "Redirect loop detected: Source path and Target URL cannot be identical." });
      }
      const reverseRule = redirectsStore.find(
        (r) =>
          r.id !== id &&
          r.enabled &&
          r.statusCode !== 410 &&
          r.sourcePath === targetNorm &&
          normalizeRedirectSourcePath(r.targetUrl) === sourcePath
      );
      if (reverseRule) {
        return res.status(400).json({ success: false, message: `Redirect loop detected with existing rule (${reverseRule.sourcePath} → ${reverseRule.targetUrl}).` });
      }
    }

    const collision = redirectsStore.find((r) => r.id !== id && r.sourcePath === sourcePath);
    if (collision) {
      return res.status(409).json({ success: false, message: `Another rule for '${sourcePath}' already exists.` });
    }

    const updatedRule: RedirectRule = {
      ...existing,
      sourcePath,
      targetUrl: targetCheck.normalized,
      statusCode,
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : existing.enabled,
      matchTrailingSlash: body.matchTrailingSlash !== undefined ? Boolean(body.matchTrailingSlash) : existing.matchTrailingSlash,
      note: body.note !== undefined ? stripPlainTextTags(body.note, 200) : existing.note,
      updatedAt: new Date().toISOString(),
    };

    redirectsStore[idx] = updatedRule;
    writeJsonData(REDIRECTS_FILE, redirectsStore);
    return res.json({ success: true, rule: updatedRule, rules: redirectsStore });
  });

  app.delete("/api/admin/redirects/:id", writeRateLimiter, requireApiAuth, (req, res) => {
    const { id } = req.params;
    const before = redirectsStore.length;
    redirectsStore = redirectsStore.filter((r) => r.id !== id);
    if (redirectsStore.length === before) {
      return res.status(404).json({ success: false, message: "Redirect rule not found." });
    }
    writeJsonData(REDIRECTS_FILE, redirectsStore);
    return res.json({ success: true, id, rules: redirectsStore });
  });

  if (options.attachTerminalHandlers) {
    app.use(notFoundHandler);
    app.use(globalErrorHandler);
  }

  return {
    app,
    envConfig,
    getNewsStore: () => newsStore,
    getGlobalRatesStore: () => globalRatesStore,
    getRedirectsStore: () => redirectsStore,
    recordRedirectHit,
    sanitizeServerArticleHtml,
  };
}
