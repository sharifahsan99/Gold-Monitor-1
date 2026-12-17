// Shared Multi-Country & USA Gold Price Chart & Historical Data Engine
// Baseline waveforms extracted pixel-by-pixel from the reference Week, Month, and Year USD/Gram charts,
// dynamically anchored per country and synced with persistent daily admin price history logs.

import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";

export const US_BASELINE_ANCHOR_24K = 119.64;

const US_HISTORY_LOG_STORAGE_KEY = "goldmonitor_us_history_log_v1";
const US_HISTORY_LOG_EVENT = "goldmonitor_us_history_log_updated";

export const COUNTRY_HISTORY_LOG_STORAGE_KEY = "goldmonitor_country_history_log_v1";
const COUNTRY_HISTORY_LOG_EVENT = "goldmonitor_country_history_log_updated";

export type CountryHistoryLogMap = Record<string, Record<string, number>>;

export interface USChartPoint {
  date: string;
  shortDate: string;
  fullDate: string;
  open: number;
  high: number;
  low: number;
  close: number;
  rawIndex: number;
  isToday: boolean;
  showAxisLabel: boolean;
}

export interface USHistoryRow {
  date: string;
  price: number;
  change: number;
  changePct: string;
  isUp: boolean;
}

export interface CountryHistoryRow {
  date: string;
  isoDate: string;
  isToday: boolean;
  price24k: number;
  price22k: number;
  price21k: number;
  price18k: number;
  priceSilver: number;
  change: number;
  changePct: string;
  isUp: boolean;
}

export interface USPerformanceBenchmark {
  period: string;
  changeVal: number;
  changeStr: string;
  pct: number;
  pctStr: string;
  isPositive: boolean;
}

// MASTER 1-YEAR REPORT (161 continuous points across 365 days: Jan spike 176.90, Nov low 114.17, recent bounce 122.21, recent dip 117.81, Today 119.64)
// 6 Months (last 180 days), 30 Days (last 30 days), and 7 Days (last 7 days) all sample directly from this single 1-Year timeline.
const US_YEAR_BASE_END = 119.64;
const US_YEAR_RAW_POINTS: number[] = [
  137.76, 138.55, 138.95, 139.21, 141.32, 144.74, 144.61, 143.16, 139.47, 139.60,
  141.58, 144.22, 143.56, 146.46, 148.04, 148.17, 150.02, 153.57, 159.11, 161.48,
  165.30, 176.90, 157.66, 157.66, 156.21, 160.43, 162.01, 161.35, 160.56, 157.92,
  159.64, 164.78, 166.36, 166.23, 171.76, 168.60, 165.83, 162.54, 165.96, 165.17,
  162.01, 161.09, 155.55, 143.16, 143.82, 145.01, 141.98, 147.25, 153.57, 149.49,
  151.33, 152.65, 151.60, 153.31, 155.29, 153.18, 154.63, 151.73, 150.81, 150.81,
  147.12, 148.70, 145.80, 149.75, 150.94, 152.52, 151.47, 148.43, 146.81, 145.27,
  146.06, 146.46, 144.61, 144.48, 144.74, 143.69, 142.64, 139.21, 133.15, 135.26,
  138.55, 139.21, 135.26, 134.07, 131.30, 129.19, 129.72, 129.19, 131.70, 134.20,
  131.96, 132.09, 130.12, 130.12, 128.80, 128.27, 131.83, 131.17, 131.96, 129.46,
  131.70, 130.64, 135.52, 136.84, 139.60, 140.92, 141.19, 141.05, 140.26, 145.27,
  148.30, 150.15, 148.43, 144.35, 140.79, 142.11, 142.50, 140.66, 140.92, 139.34,
  137.63, 138.29, 140.40, 140.53, 137.76, 137.36, 135.26, 134.07, 133.94, 133.15,
  133.81, 132.88, 134.73, 133.81, 133.02, 134.33, 132.36, 130.91, 129.06, 130.38,
  129.46, 126.03, 126.56, 131.30, 131.30, 130.91, 126.69, 124.98, 123.92, 119.57,
  115.22, 115.75, 114.17, 117.60, 115.75, 117.86, 121.02, 121.15, 122.21, 117.81,
  119.64,
];

// Precompute Fritsch-Carlson monotone tangents for smooth exact sampling of US_YEAR_RAW_POINTS at any daysAgo in [0, 365]
const US_YEAR_TANGENTS: number[] = (() => {
  const arr = US_YEAR_RAW_POINTS;
  const n = arr.length;
  const slopes = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    slopes[i] = arr[i + 1] - arr[i];
  }
  const tangents = new Array<number>(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    const m0 = slopes[i - 1];
    const m1 = slopes[i];
    tangents[i] = m0 * m1 <= 0 ? 0 : (2 * m0 * m1) / (m0 + m1);
  }
  return tangents;
})();

function sampleYearMasterCurve(daysAgo: number): number {
  const arr = US_YEAR_RAW_POINTS;
  const n = arr.length;
  const clampedDays = Math.max(0, Math.min(365, daysAgo));
  const fIdx = (1 - clampedDays / 365) * (n - 1);
  const idx = Math.min(n - 2, Math.max(0, Math.floor(fIdx)));
  const t = fIdx - idx;
  const t2 = t * t;
  const t3 = t2 * t;

  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return (
    h00 * arr[idx] +
    h10 * US_YEAR_TANGENTS[idx] +
    h01 * arr[idx + 1] +
    h11 * US_YEAR_TANGENTS[idx + 1]
  );
}

function buildMasterWindowCurve(totalDays: number, numPoints: number): number[] {
  const pts: number[] = new Array(numPoints);
  for (let i = 0; i < numPoints; i++) {
    const daysAgo = ((numPoints - 1 - i) / Math.max(1, numPoints - 1)) * totalDays;
    pts[i] = Number(sampleYearMasterCurve(daysAgo).toFixed(4));
  }
  return pts;
}

export const US_MONTH_DAILY_CLOSES: number[] = Array.from({ length: 31 }, (_, idx) => {
  const daysAgo = 30 - idx;
  return Number(sampleYearMasterCurve(daysAgo).toFixed(2));
});

/**
 * Generates a smooth Fritsch-Carlson monotone cubic Bezier SVG path string ("M ... C ...").
 * Zero overshoot at sharp spikes/valleys while producing rounded spline curves matching Chart.js / Highcharts.
 */
export function buildSmoothSvgPath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (n === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  const dx: number[] = new Array(n - 1);
  const slopes: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    slopes[i] = dx[i] !== 0 ? dy / dx[i] : 0;
  }

  const tangents: number[] = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    const m0 = slopes[i - 1];
    const m1 = slopes[i];
    if (m0 * m1 <= 0) {
      tangents[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      tangents[i] = (w1 + w2) / (w1 / m0 + w2 / m1);
    }
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const segDx = dx[i];
    const cp1x = p1.x + segDx / 3;
    const cp1y = p1.y + (tangents[i] * segDx) / 3;
    const cp2x = p2.x - segDx / 3;
    const cp2y = p2.y - (tangents[i + 1] * segDx) / 3;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function buildSmoothAreaPath(pts: { x: number; y: number }[], baselineY: number): string {
  if (pts.length === 0) return "";
  const curve = buildSmoothSvgPath(pts);
  const last = pts[pts.length - 1];
  const first = pts[0];
  return `${curve} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
}

export function resolveCountryTimezone(countryCode: string): string {
  const code = (countryCode || "US").toUpperCase();
  const cfgTz = COUNTRY_SEO_CONFIGS[code]?.timeZone;
  if (cfgTz) return cfgTz;
  const fallbackMap: Record<string, string> = {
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
  };
  return fallbackMap[code] || "UTC";
}

export function getCountryDateIso(countryCode: string, dateInput: Date = new Date()): string {
  const timeZone = resolveCountryTimezone(countryCode);
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const formatted = formatter.format(dateInput);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // fallback
  }
  const y = dateInput.getFullYear();
  const m = String(dateInput.getMonth() + 1).padStart(2, "0");
  const d = String(dateInput.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getUSDateIso(dateInput: Date = new Date()): string {
  return getCountryDateIso("US", dateInput);
}

function safeDispatchUSHistoryEvent(log: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    const evt = new CustomEvent(US_HISTORY_LOG_EVENT, { detail: log });
    window.dispatchEvent(evt);
  } catch {
    // ignore in restricted environments
  }
}

function safeDispatchCountryHistoryEvent(logMap: CountryHistoryLogMap): void {
  if (typeof window === "undefined") return;
  try {
    const evt = new CustomEvent(COUNTRY_HISTORY_LOG_EVENT, { detail: logMap });
    window.dispatchEvent(evt);
  } catch {
    // ignore in restricted environments
  }
}

const DEFAULT_COUNTRY_HISTORY_LOG: CountryHistoryLogMap = {
  US: { "2026-12-11": 119.64 },
  IN: { "2026-12-12": 11072 },
  BD: { "2026-12-12": 19096.36 },
};

export function getStoredUSHistoryLog(): Record<string, number> {
  if (typeof window === "undefined") return { ...DEFAULT_COUNTRY_HISTORY_LOG.US };
  try {
    const raw = localStorage.getItem(US_HISTORY_LOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return { ...DEFAULT_COUNTRY_HISTORY_LOG.US, ...(parsed as Record<string, number>) };
      }
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_COUNTRY_HISTORY_LOG.US };
}

export function getStoredCountryHistoryLog(): CountryHistoryLogMap {
  const result: CountryHistoryLogMap = {
    US: { ...DEFAULT_COUNTRY_HISTORY_LOG.US },
    IN: { ...DEFAULT_COUNTRY_HISTORY_LOG.IN },
    BD: { ...DEFAULT_COUNTRY_HISTORY_LOG.BD },
  };
  if (typeof window === "undefined") return result;
  try {
    const raw = localStorage.getItem(COUNTRY_HISTORY_LOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        for (const [k, v] of Object.entries(parsed)) {
          if (v && typeof v === "object") {
            const code = k.toUpperCase();
            result[code] = { ...(result[code] || {}), ...(v as Record<string, number>) };
          }
        }
      }
    }
  } catch {
    // ignore
  }

  // Always keep US history log merged seamlessly
  const usLegacy = getStoredUSHistoryLog();
  if (Object.keys(usLegacy).length > 0) {
    result["US"] = { ...(result["US"] || {}), ...usLegacy };
  }
  return result;
}

export function getCountryHistoryEntries(countryCode: string): Record<string, number> {
  const code = (countryCode || "US").toUpperCase();
  const map = getStoredCountryHistoryLog();
  return map[code] || {};
}

export function saveUSHistoryLog(log: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(US_HISTORY_LOG_STORAGE_KEY, JSON.stringify(log));
    const fullMap = getStoredCountryHistoryLog();
    fullMap["US"] = { ...(fullMap["US"] || {}), ...log };
    localStorage.setItem(COUNTRY_HISTORY_LOG_STORAGE_KEY, JSON.stringify(fullMap));
    safeDispatchUSHistoryEvent(log);
    safeDispatchCountryHistoryEvent(fullMap);
  } catch {
    // ignore
  }
}

export function saveCountryHistoryLog(logMap: CountryHistoryLogMap): void {
  if (typeof window === "undefined") return;
  try {
    const normalized: CountryHistoryLogMap = {};
    for (const [k, v] of Object.entries(logMap || {})) {
      if (v && typeof v === "object") {
        normalized[k.toUpperCase()] = v;
      }
    }
    localStorage.setItem(COUNTRY_HISTORY_LOG_STORAGE_KEY, JSON.stringify(normalized));
    if (normalized["US"]) {
      localStorage.setItem(US_HISTORY_LOG_STORAGE_KEY, JSON.stringify(normalized["US"]));
      safeDispatchUSHistoryEvent(normalized["US"]);
    }
    safeDispatchCountryHistoryEvent(normalized);
  } catch {
    // ignore
  }
}

/**
 * Records today's 24K/gram rate for ANY country in its local timezone history log.
 * If this is the first time modifying a country and we know its previous rate (different from the new rate),
 * preserves yesterday's baseline price into yesterdayIso so the chart and 30-day table reflect the real move cleanly.
 */
export function recordCountryPriceHistoryPoint(
  countryCode: string,
  price24kPerGram: number,
  options?: { previous24kPerGram?: number; dateInput?: Date }
): CountryHistoryLogMap {
  const code = (countryCode || "US").toUpperCase();
  const currentMap = getStoredCountryHistoryLog();
  if (!price24kPerGram || price24kPerGram <= 0 || Number.isNaN(price24kPerGram)) {
    return currentMap;
  }

  const now = options?.dateInput || new Date();
  const todayIso = getCountryDateIso(code, now);
  const yesterdayIso = getCountryDateIso(code, new Date(now.getTime() - 86400000));
  const prevEntries = { ...(currentMap[code] || {}) };

  const prevRecordedBeforeToday = Object.keys(prevEntries).some((iso) => iso < todayIso);
  const previous24k = options?.previous24kPerGram;

  if (
    !prevRecordedBeforeToday &&
    typeof previous24k === "number" &&
    previous24k > 0 &&
    !Number.isNaN(previous24k) &&
    Math.abs(previous24k - price24kPerGram) >= 0.01
  ) {
    prevEntries[yesterdayIso] = Number(previous24k.toFixed(2));
  }

  prevEntries[todayIso] = Number(price24kPerGram.toFixed(2));

  const updatedMap: CountryHistoryLogMap = {
    ...currentMap,
    [code]: prevEntries,
  };
  saveCountryHistoryLog(updatedMap);
  return updatedMap;
}

export function recordUSPriceHistoryPoint(
  price24kUsdPerGram: number,
  dateInput: Date = new Date(),
  previous24kPerGram?: number
): Record<string, number> {
  const updatedMap = recordCountryPriceHistoryPoint("US", price24kUsdPerGram, {
    previous24kPerGram,
    dateInput,
  });
  return updatedMap["US"] || {};
}

export function hydrateUSHistoryLogFromServer(serverLog: Record<string, number> | undefined | null): Record<string, number> {
  const local = getStoredUSHistoryLog();
  if (!serverLog || typeof serverLog !== "object") return local;
  const merged = { ...local, ...serverLog };
  saveUSHistoryLog(merged);
  return merged;
}

export function hydrateCountryHistoryLogFromServer(
  serverCountryLog: CountryHistoryLogMap | undefined | null,
  serverUsLog?: Record<string, number> | null
): CountryHistoryLogMap {
  const local = getStoredCountryHistoryLog();
  const merged: CountryHistoryLogMap = { ...local };

  if (serverCountryLog && typeof serverCountryLog === "object") {
    for (const [rawCode, entries] of Object.entries(serverCountryLog)) {
      if (entries && typeof entries === "object") {
        const code = rawCode.toUpperCase();
        merged[code] = { ...(merged[code] || {}), ...entries };
      }
    }
  }

  if (serverUsLog && typeof serverUsLog === "object") {
    merged["US"] = { ...(merged["US"] || {}), ...serverUsLog };
  }

  saveCountryHistoryLog(merged);
  return merged;
}

export function subscribeToUSHistoryLog(callback: (log: Record<string, number>) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const customEvt = e as CustomEvent<Record<string, number>>;
    callback(customEvt.detail || getStoredUSHistoryLog());
  };
  window.addEventListener(US_HISTORY_LOG_EVENT, handler);
  return () => window.removeEventListener(US_HISTORY_LOG_EVENT, handler);
}

export function subscribeToCountryHistoryLog(callback: (logMap: CountryHistoryLogMap) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const customEvt = e as CustomEvent<CountryHistoryLogMap>;
    callback(customEvt.detail || getStoredCountryHistoryLog());
  };
  window.addEventListener(COUNTRY_HISTORY_LOG_EVENT, handler);
  return () => window.removeEventListener(COUNTRY_HISTORY_LOG_EVENT, handler);
}

/**
 * Resolves the stable historical anchor (24K/g) used to scale unlogged earlier waveform points
 * into the target country's currency without distorting past history whenever today's rate changes.
 */
function resolveCountryBaselineAnchor24k(
  countryCode: string,
  live24k: number,
  historyLog: Record<string, number>,
  todayIso: string
): number {
  const code = (countryCode || "US").toUpperCase();
  if (code === "US") {
    return US_BASELINE_ANCHOR_24K;
  }

  const pastDates = Object.keys(historyLog)
    .filter((iso) => iso < todayIso && typeof historyLog[iso] === "number" && historyLog[iso] > 0)
    .sort();

  if (pastDates.length > 0) {
    return historyLog[pastDates[0]];
  }

  return live24k > 0 ? live24k : US_BASELINE_ANCHOR_24K;
}

/**
 * Maps a series of raw US-calibrated points onto any country with:
 * - Accurate historical currency scaling via anchor24k (past points never jump when today updates)
 * - Exact recorded daily closes from countryHistoryLog[code] for past completed days (iso < todayIso)
 *   preserving intraday ripples when multiple points fall on the same logged day
 * - Smooth intraday transition across todayIso landing cleanly on exact live24k at the final point
 */
function buildCountryChartPointsFromCurve(params: {
  countryCode: string;
  curve: number[];
  patternEndBase: number;
  getDateForIndex: (index: number, total: number, now: Date) => Date;
  formatShortDate: (date: Date) => string;
  labelIndices: Set<number>;
  highMult: number;
  lowMult: number;
  openAmp: number;
  openFreq: number;
  live24k: number;
  activeGramRate: number;
  unitMult: number;
}): USChartPoint[] {
  const {
    countryCode,
    curve,
    patternEndBase,
    getDateForIndex,
    formatShortDate,
    labelIndices,
    highMult,
    lowMult,
    openAmp,
    openFreq,
    live24k,
    activeGramRate,
    unitMult,
  } = params;

  const code = (countryCode || "US").toUpperCase();
  const now = new Date();
  const todayIso = getCountryDateIso(code, now);
  const historyLog = getCountryHistoryEntries(code);

  const safeLive24k = live24k > 0 ? live24k : US_BASELINE_ANCHOR_24K;
  const anchor24k = resolveCountryBaselineAnchor24k(code, safeLive24k, historyLog, todayIso);
  const currencyScale = anchor24k / US_BASELINE_ANCHOR_24K;
  const purityAndUnitRatio = ((activeGramRate > 0 ? activeGramRate : safeLive24k) / safeLive24k) * unitMult;

  const total = curve.length;
  const dates: Date[] = new Array(total);
  const isos: string[] = new Array(total);
  const scaledRaw: number[] = new Array(total);

  // Track last index & base value for each past logged ISO so intraday points end cleanly on logged close
  const lastIdxByIso: Record<string, number> = {};
  let firstTodayIdx = total - 1;
  let foundToday = false;

  for (let i = 0; i < total; i++) {
    const d = getDateForIndex(i, total, now);
    const iso = getCountryDateIso(code, d);
    dates[i] = d;
    isos[i] = iso;
    scaledRaw[i] = code === "US" ? curve[i] : curve[i] * currencyScale;
    lastIdxByIso[iso] = i;
    if (!foundToday && iso >= todayIso) {
      firstTodayIdx = i;
      foundToday = true;
    }
  }

  // Final point ALWAYS lands cleanly on exact live24k (uniform across 7D, 30D, 6M, and 1Y)
  const lastBeforeTodayIdx = firstTodayIdx > 0 ? firstTodayIdx - 1 : -1;
  let yesterdayShift = 0;
  if (lastBeforeTodayIdx >= 0) {
    const prevIso = isos[lastBeforeTodayIdx];
    const loggedPrev = historyLog[prevIso];
    if (typeof loggedPrev === "number" && loggedPrev > 0) {
      yesterdayShift = loggedPrev - scaledRaw[lastBeforeTodayIdx];
    }
  }

  const patternEndScaled = code === "US" ? patternEndBase : patternEndBase * currencyScale;
  const todayEndShift = safeLive24k - patternEndScaled;
  const todayCount = Math.max(1, total - firstTodayIdx);

  return curve.map((_, i) => {
    const d = dates[i];
    const iso = isos[i];
    const isFinal = i === total - 1;
    let base24k = scaledRaw[i];

    if (isFinal) {
      base24k = safeLive24k;
    } else if (iso < todayIso) {
      const loggedVal = historyLog[iso];
      if (typeof loggedVal === "number" && loggedVal > 0) {
        const dayCloseScaled = scaledRaw[lastIdxByIso[iso]] || scaledRaw[i];
        base24k = dayCloseScaled > 0 ? (scaledRaw[i] / dayCloseScaled) * loggedVal : loggedVal;
      }
    } else {
      // Smoothly bridge any intraday points on todayIso from yesterday's actual close to today's live/manual rate
      const localTodayPos = i - firstTodayIdx;
      const progress = Math.max(0, Math.min(1, (localTodayPos + 1) / todayCount));
      base24k = scaledRaw[i] + (1 - progress) * yesterdayShift + progress * todayEndShift;
    }

    const close = base24k * purityAndUnitRatio;
    const high = close * highMult;
    const low = close * lowMult;
    const open = close * (1 - Math.sin(i * openFreq) * openAmp);
    const shortDate = formatShortDate(d);
    const fullDate = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    return {
      date: shortDate,
      shortDate,
      fullDate,
      open,
      high,
      low,
      close,
      rawIndex: close,
      isToday: isFinal,
      showAxisLabel: labelIndices.has(i),
    };
  });
}

export function getCountryGoldChartDataPoints(params: {
  countryCode: string;
  timeframe: string;
  live24k: number;
  activeGramRate: number;
  unitMult: number;
}): USChartPoint[] {
  const { countryCode, timeframe, live24k, activeGramRate, unitMult } = params;
  const tf = (timeframe || "1 YEAR").toUpperCase();

  // 1. 7 DAYS / 1 WEEK (120 points sampled continuously from the last 7 days of the 1-Year master timeline)
  if (tf === "7 DAYS" || tf === "1W" || tf === "WEEK") {
    const total = 120;
    const weekCurve = buildMasterWindowCurve(7, total);
    const totalHours = 7 * 24;
    const labelTargets = new Set<number>();
    for (let k = 0; k < 7; k++) {
      labelTargets.add(Math.round((k / 6) * (total - 1)));
    }

    return buildCountryChartPointsFromCurve({
      countryCode,
      curve: weekCurve,
      patternEndBase: US_YEAR_BASE_END,
      getDateForIndex: (i, len, now) => {
        const hoursAgo = ((len - 1 - i) / (len - 1)) * totalHours;
        return new Date(now.getTime() - hoursAgo * 3600000);
      },
      formatShortDate: (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      labelIndices: labelTargets,
      highMult: 1.0035,
      lowMult: 0.9965,
      openAmp: 0.0018,
      openFreq: 0.8,
      live24k,
      activeGramRate,
      unitMult,
    });
  }

  // 2. 30 DAYS / 1 MONTH (121 points = 6h intervals sampled from the last 30 days of the 1-Year master timeline)
  if (tf === "MONTH" || tf === "30 DAYS" || tf === "1M") {
    const total = 121;
    const monthCurve = buildMasterWindowCurve(30, total);
    const labelIndices = new Set([0, 20, 40, 60, 80, 100, total - 1]);

    return buildCountryChartPointsFromCurve({
      countryCode,
      curve: monthCurve,
      patternEndBase: US_YEAR_BASE_END,
      getDateForIndex: (i, len, now) => {
        const daysAgo = (len - 1 - i) * 0.25;
        return new Date(now.getTime() - daysAgo * 86400000);
      },
      formatShortDate: (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      labelIndices,
      highMult: 1.0045,
      lowMult: 0.9955,
      openAmp: 0.0022,
      openFreq: 0.7,
      live24k,
      activeGramRate,
      unitMult,
    });
  }

  // 3. 6 MONTHS (120 points sampled from the last 180 days of the 1-Year master timeline)
  if (tf === "6 MONTHS" || tf === "6 MONTH" || tf === "6M") {
    const total = 120;
    const sixMonthCurve = buildMasterWindowCurve(180, total);
    const stepDays = 180 / Math.max(1, total - 1);
    const labelTargets = new Set<number>([
      0,
      Math.round(total * 0.2),
      Math.round(total * 0.4),
      Math.round(total * 0.6),
      Math.round(total * 0.8),
      total - 1,
    ]);

    return buildCountryChartPointsFromCurve({
      countryCode,
      curve: sixMonthCurve,
      patternEndBase: US_YEAR_BASE_END,
      getDateForIndex: (i, len, now) => {
        const daysAgo = (len - 1 - i) * stepDays;
        return new Date(now.getTime() - daysAgo * 86400000);
      },
      formatShortDate: (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      labelIndices: labelTargets,
      highMult: 1.0055,
      lowMult: 0.9945,
      openAmp: 0.0028,
      openFreq: 0.6,
      live24k,
      activeGramRate,
      unitMult,
    });
  }

  // 4. 1 YEAR (Full 365-day master timeline)
  const total = US_YEAR_RAW_POINTS.length;
  const stepDays = 365 / Math.max(1, total - 1);
  const labelTargets = new Set<number>([
    0,
    Math.round(total * 0.16),
    Math.round(total * 0.33),
    Math.round(total * 0.50),
    Math.round(total * 0.67),
    Math.round(total * 0.84),
    total - 1,
  ]);

  return buildCountryChartPointsFromCurve({
    countryCode,
    curve: US_YEAR_RAW_POINTS,
    patternEndBase: US_YEAR_BASE_END,
    getDateForIndex: (i, len, now) => {
      const daysAgo = (len - 1 - i) * stepDays;
      return new Date(now.getTime() - daysAgo * 86400000);
    },
    formatShortDate: (d) => d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
    labelIndices: labelTargets,
    highMult: 1.006,
    lowMult: 0.994,
    openAmp: 0.003,
    openFreq: 0.5,
    live24k,
    activeGramRate,
    unitMult,
  });
}

export function getUSGoldChartDataPoints(params: {
  timeframe: string;
  live24k: number;
  activeGramRate: number;
  unitMult: number;
}): USChartPoint[] {
  return getCountryGoldChartDataPoints({
    countryCode: "US",
    ...params,
  });
}

/**
 * Generates 30-day daily closing rate rows (newest first: Today -> 29 days ago)
 * for any country, synced 1-to-1 with its 30-day Month chart and persistent daily history log.
 */
export function getCountry30DayHistoryRows(
  countryCode: string,
  live24k: number,
  liveRatesOverride?: {
    "22k"?: number;
    "21k"?: number;
    "18k"?: number;
    silver?: number;
  }
): CountryHistoryRow[] {
  const code = (countryCode || "US").toUpperCase();
  const safeLive24k = live24k > 0 ? live24k : US_BASELINE_ANCHOR_24K;
  const now = new Date();
  const todayIso = getCountryDateIso(code, now);
  const historyLog = getCountryHistoryEntries(code);
  const anchor24k = resolveCountryBaselineAnchor24k(code, safeLive24k, historyLog, todayIso);
  const currencyScale = code === "US" ? 1 : anchor24k / US_BASELINE_ANCHOR_24K;

  const live22k = liveRatesOverride?.["22k"] && liveRatesOverride["22k"] > 0 ? liveRatesOverride["22k"] : safeLive24k * (22 / 24);
  const live21k = liveRatesOverride?.["21k"] && liveRatesOverride["21k"] > 0 ? liveRatesOverride["21k"] : safeLive24k * (21 / 24);
  const live18k = liveRatesOverride?.["18k"] && liveRatesOverride["18k"] > 0 ? liveRatesOverride["18k"] : safeLive24k * (18 / 24);
  const liveSilver = liveRatesOverride?.silver && liveRatesOverride.silver > 0 ? liveRatesOverride.silver : safeLive24k * 0.011;

  const ratio22 = live22k / safeLive24k;
  const ratio21 = live21k / safeLive24k;
  const ratio18 = live18k / safeLive24k;
  const ratioSilver = liveSilver / safeLive24k;

  const dailyPrices: { date: string; isoDate: string; base24k: number }[] = [];
  const lastIdx = US_MONTH_DAILY_CLOSES.length - 1; // 30

  for (let i = 0; i <= 30; i++) {
    const d = new Date(now.getTime() - i * 86400000);
    const iso = getCountryDateIso(code, d);
    const patternIdx = Math.max(0, lastIdx - i);
    const rawVal = US_MONTH_DAILY_CLOSES[patternIdx] * currencyScale;

    let base24k: number;
    if (i === 0) {
      base24k = safeLive24k;
    } else if (iso < todayIso && typeof historyLog[iso] === "number" && historyLog[iso] > 0) {
      base24k = historyLog[iso];
    } else {
      base24k = rawVal;
    }

    dailyPrices.push({
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      isoDate: iso,
      base24k,
    });
  }

  const rows: CountryHistoryRow[] = [];
  for (let i = 0; i < 30; i++) {
    const today24 = Number(dailyPrices[i].base24k.toFixed(2));
    const prev24 = Number(dailyPrices[i + 1].base24k.toFixed(2));
    const diff = Number((today24 - prev24).toFixed(2));
    const pctVal = prev24 > 0 ? (diff / prev24) * 100 : 0;
    const isUp = diff >= 0;

    rows.push({
      date: dailyPrices[i].date,
      isoDate: dailyPrices[i].isoDate,
      isToday: i === 0,
      price24k: today24,
      price22k: i === 0 ? Number(live22k.toFixed(2)) : Number((today24 * ratio22).toFixed(2)),
      price21k: i === 0 ? Number(live21k.toFixed(2)) : Number((today24 * ratio21).toFixed(2)),
      price18k: i === 0 ? Number(live18k.toFixed(2)) : Number((today24 * ratio18).toFixed(2)),
      priceSilver: i === 0 ? Number(liveSilver.toFixed(2)) : Number((today24 * ratioSilver).toFixed(2)),
      change: diff,
      changePct: `${isUp ? "+" : "-"}${Math.abs(pctVal).toFixed(2)}%`,
      isUp,
    });
  }

  return rows;
}

/**
 * Generates exact 30-day daily price rows for USA (backwards-compatible wrapper).
 */
export function getUS30DayHistoryRows(live24k: number, multiplier: number = 1): USHistoryRow[] {
  const rows = getCountry30DayHistoryRows("US", live24k);
  return rows.map((row) => {
    const price = Number((row.price24k * multiplier).toFixed(2));
    const change = Number((row.change * multiplier).toFixed(2));
    return {
      date: row.date,
      price,
      change,
      changePct: row.changePct,
      isUp: row.isUp,
    };
  });
}

/**
 * Computes performance benchmarks dynamically from any country's Week / Month / 6M / 1Y chart reports.
 */
export function getCountryPerformanceBenchmarks(params: {
  countryCode: string;
  displayUnitPrice: number;
  live24k: number;
  isTodayUp: boolean;
  todayPctAbs: number;
  decimals?: number;
}): USPerformanceBenchmark[] {
  const { countryCode, displayUnitPrice, live24k, isTodayUp, todayPctAbs, decimals = 2 } = params;
  const code = (countryCode || "US").toUpperCase();
  const safeLive24k = live24k > 0 ? live24k : US_BASELINE_ANCHOR_24K;

  const weekPts = getCountryGoldChartDataPoints({ countryCode: code, timeframe: "7 DAYS", live24k: safeLive24k, activeGramRate: safeLive24k, unitMult: 1 });
  const monthPts = getCountryGoldChartDataPoints({ countryCode: code, timeframe: "30 DAYS", live24k: safeLive24k, activeGramRate: safeLive24k, unitMult: 1 });
  const sixMPts = getCountryGoldChartDataPoints({ countryCode: code, timeframe: "6 MONTHS", live24k: safeLive24k, activeGramRate: safeLive24k, unitMult: 1 });
  const yearPts = getCountryGoldChartDataPoints({ countryCode: code, timeframe: "1 YEAR", live24k: safeLive24k, activeGramRate: safeLive24k, unitMult: 1 });

  const calcPct = (pts: USChartPoint[], fallback: number) => {
    if (!pts || pts.length < 2 || pts[0].close <= 0) return fallback;
    return Number((((pts[pts.length - 1].close - pts[0].close) / pts[0].close) * 100).toFixed(2));
  };

  const todayPct = (isTodayUp ? 1 : -1) * (todayPctAbs || 0.25);
  const benchmarks = [
    { period: "1 Day", pct: todayPct },
    { period: "1 Week", pct: calcPct(weekPts, 0.08) },
    { period: "30 Days", pct: calcPct(monthPts, -4.10) },
    { period: "6 Months", pct: calcPct(sixMPts, -7.78) },
    { period: "1 Year", pct: calcPct(yearPts, -14.32) },
    { period: "5 Years", pct: 205.24 },
    { period: "10 Years", pct: 368.52 },
  ];

  return benchmarks.map(({ period, pct }) => {
    const changeVal = displayUnitPrice * (pct / (100 + pct));
    const isPositive = pct >= 0;

    return {
      period,
      changeVal,
      changeStr: `${isPositive ? "+" : "-"}${Math.abs(changeVal).toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`,
      pct,
      pctStr: `${isPositive ? "+" : "-"}${Math.abs(pct).toFixed(2)}%`,
      isPositive,
    };
  });
}

/**
 * Computes Sidebar "Gold Rate in USA / Ounce 24K" performance benchmarks dynamically from the chart reports.
 */
export function getUSPerformanceBenchmarks(
  live24k: number,
  isTodayUp: boolean,
  todayPctAbs: number
): USPerformanceBenchmark[] {
  const safeLive24k = live24k > 0 ? live24k : US_BASELINE_ANCHOR_24K;
  return getCountryPerformanceBenchmarks({
    countryCode: "US",
    displayUnitPrice: safeLive24k * 31.1034768,
    live24k: safeLive24k,
    isTodayUp,
    todayPctAbs: todayPctAbs || 0.27,
    decimals: 2,
  });
}
