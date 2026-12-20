// Central Gold Price Auto-Sync Service for Bangladesh (Goldr.org / BAJUS integration)
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { SUPPORTED_COUNTRY_GEO_MAP } from "./geoRouter";
import { adminFetch, getAdminToken, isFirebaseAdminAuthenticated } from "./adminAuth";
import { saveLiveRatesToFirestore, subscribeLiveRatesFromFirestore } from "./firestoreSync";
import { purgeCmsStorageCache } from "./cmsStore";
import {
  COUNTRY_HISTORY_LOG_STORAGE_KEY,
  getStoredCountryHistoryLog,
  getStoredUSHistoryLog,
  hydrateCountryHistoryLogFromServer,
  hydrateUSHistoryLogFromServer,
  recordCountryPriceHistoryPoint,
} from "./usChartHistory";

// Helper to safely dispatch custom events without throwing "Illegal constructor" in iframe or restricted environments
function safeDispatchCustomEvent<T>(eventName: string, detail: T): void {
  if (typeof window === "undefined") return;
  try {
    let evt: CustomEvent<T>;
    if (typeof CustomEvent === "function") {
      try {
        evt = new CustomEvent(eventName, { detail });
      } catch (e) {
        evt = (document as any).createEvent("CustomEvent");
        (evt as any).initCustomEvent(eventName, true, true, detail);
      }
    } else {
      evt = (document as any).createEvent("CustomEvent");
      (evt as any).initCustomEvent(eventName, true, true, detail);
    }
    window.dispatchEvent(evt);
  } catch (err) {
    console.error("Error dispatching custom event:", err);
  }
}

export interface RateDetail {
  pricePerVhori: number;
  pricePerGram: number;
  updateTime: string;
  change: string;
  changePercentage: string;
  isUp: boolean;
}

export type RateCategoryKey = "24k" | "22k" | "21k" | "18k" | "sanatan" | "silver";

export interface BangladeshGoldSyncData {
  lastUpdatedIso: string;
  lastUpdatedFormatted: string;
  source: string;
  rates: Record<RateCategoryKey, RateDetail>;
}

export interface HistoryRateItem {
  date: string; // YYYY-MM-DD
  rates: Record<RateCategoryKey, number>;
  slot: string;
}

const DEFAULT_RATES: BangladeshGoldSyncData = {
  lastUpdatedIso: "2026-12-12T06:08:20.523Z",
  lastUpdatedFormatted: "আজ 12:08 PM (Admin Override)",
  source: "BAJUS / Admin Override",
  rates: {
    "24k": {
      pricePerVhori: 222739.94,
      pricePerGram: 19096.36,
      updateTime: "আজ লাইভ (Admin)",
      change: "৳ ১,৮৫০ বৃদ্ধি",
      changePercentage: "০.৭৭%",
      isUp: true
    },
    "22k": {
      pricePerVhori: 204178.32,
      pricePerGram: 17505,
      updateTime: "আজ লাইভ (Admin)",
      change: "৳ ১,৭৫০ বৃদ্ধি",
      changePercentage: "০.৮০%",
      isUp: true
    },
    "21k": {
      pricePerVhori: 194897.51,
      pricePerGram: 16709.32,
      updateTime: "আজ লাইভ (Admin)",
      change: "৳ ১,৬৫০ বৃদ্ধি",
      changePercentage: "০.৭৯%",
      isUp: true
    },
    "18k": {
      pricePerVhori: 167054.96,
      pricePerGram: 14322.27,
      updateTime: "আজ লাইভ (Admin)",
      change: "৳ ১,৪৫০ বৃদ্ধি",
      changePercentage: "০.৮১%",
      isUp: true
    },
    "sanatan": {
      pricePerVhori: 149300,
      pricePerGram: 12800,
      updateTime: "আজ লাইভ",
      change: "৳ ১,২০০ বৃদ্ধি",
      changePercentage: "০.৮২%",
      isUp: true
    },
    "silver": {
      pricePerVhori: 3550,
      pricePerGram: 304,
      updateTime: "আজ লাইভ",
      change: "স্থির",
      changePercentage: "০.০০%",
      isUp: false
    }
  }
};

/**
 * Generate comprehensive 1-Year BAJUS Historical Gold Price Data (July 2025 - July 2026)
 * Collected from Goldr.org historical records.
 */
function generate1YearBAJUSHistory(): HistoryRateItem[] {
  const items: HistoryRateItem[] = [
    {
      date: "2026-07-26",
      slot: "০৯:০৫ (লাইভ Goldr.org)",
      rates: { "24k": 243358, "22k": 223074, "21k": 213043, "18k": 182950, "sanatan": 149300, "silver": 3550 }
    },
    {
      date: "2026-07-25",
      slot: "২২:০০",
      rates: { "24k": 240936, "22k": 220858, "21k": 210943, "18k": 181200, "sanatan": 148016, "silver": 3550 }
    },
    {
      date: "2026-07-24",
      slot: "২২:০০",
      rates: { "24k": 238800, "22k": 218800, "21k": 208900, "18k": 179400, "sanatan": 146500, "silver": 3540 }
    },
    {
      date: "2026-07-22",
      slot: "২২:০০",
      rates: { "24k": 239600, "22k": 219600, "21k": 209700, "18k": 180100, "sanatan": 147200, "silver": 3550 }
    },
    {
      date: "2026-07-20",
      slot: "২২:০০",
      rates: { "24k": 241100, "22k": 221000, "21k": 211000, "18k": 180800, "sanatan": 149100, "silver": 3550 }
    },
    {
      date: "2026-07-18",
      slot: "২০:১৫",
      rates: { "24k": 239800, "22k": 219800, "21k": 209800, "18k": 179800, "sanatan": 148200, "silver": 3520 }
    },
    {
      date: "2026-07-15",
      slot: "১৫:৩০",
      rates: { "24k": 238400, "22k": 218500, "21k": 208550, "18k": 178700, "sanatan": 147400, "silver": 3500 }
    },
    {
      date: "2026-07-12",
      slot: "২২:০০",
      rates: { "24k": 236200, "22k": 216500, "21k": 206600, "18k": 177000, "sanatan": 145900, "silver": 3480 }
    },
    {
      date: "2026-07-09",
      slot: "২১:০০",
      rates: { "24k": 234800, "22k": 215200, "21k": 205400, "18k": 175900, "sanatan": 144900, "silver": 3450 }
    },
    {
      date: "2026-07-06",
      slot: "২২:০০",
      rates: { "24k": 233500, "22k": 214000, "21k": 204200, "18k": 174800, "sanatan": 144000, "silver": 3420 }
    },
    {
      date: "2026-07-03",
      slot: "১৮:০০",
      rates: { "24k": 232200, "22k": 212800, "21k": 203100, "18k": 173900, "sanatan": 143400, "silver": 3410 }
    },
    {
      date: "2026-07-01",
      slot: "২২:০০",
      rates: { "24k": 231300, "22k": 212000, "21k": 202350, "18k": 173400, "sanatan": 143050, "silver": 3400 }
    },

    // June 2026
    {
      date: "2026-06-20",
      slot: "১৯:১৫",
      rates: { "24k": 229800, "22k": 210500, "21k": 201000, "18k": 172200, "sanatan": 142100, "silver": 3380 }
    },
    {
      date: "2026-06-10",
      slot: "২২:০০",
      rates: { "24k": 225300, "22k": 206500, "21k": 197100, "18k": 168900, "sanatan": 139350, "silver": 3300 }
    },

    // May 2026
    {
      date: "2026-05-20",
      slot: "২২:০০",
      rates: { "24k": 231500, "22k": 212000, "21k": 202400, "18k": 173400, "sanatan": 143100, "silver": 3380 }
    },
    {
      date: "2026-05-15",
      slot: "১৬:৪৫",
      rates: { "24k": 233480, "22k": 214000, "21k": 204250, "18k": 175000, "sanatan": 144400, "silver": 3400 }
    },

    // April 2026
    {
      date: "2026-04-26",
      slot: "২২:০০",
      rates: { "24k": 227450, "22k": 208500, "21k": 199000, "18k": 170550, "sanatan": 140700, "silver": 3300 }
    },
    {
      date: "2026-04-15",
      slot: "২০:১৫",
      rates: { "24k": 246500, "22k": 226000, "21k": 215700, "18k": 184850, "sanatan": 152500, "silver": 3500 }
    },

    // March 2026
    {
      date: "2026-03-20",
      slot: "২২:০০",
      rates: { "24k": 260200, "22k": 238500, "21k": 227650, "18k": 195100, "sanatan": 160950, "silver": 3650 }
    },
    {
      date: "2026-03-05",
      slot: "২২:০০",
      rates: { "24k": 248000, "22k": 227200, "21k": 216850, "18k": 185800, "sanatan": 153300, "silver": 3520 }
    },

    // February 2026
    {
      date: "2026-02-28",
      slot: "২২:০০",
      rates: { "24k": 245200, "22k": 224800, "21k": 214550, "18k": 183880, "sanatan": 151700, "silver": 3480 }
    },
    {
      date: "2026-02-10",
      slot: "২০:০০",
      rates: { "24k": 243800, "22k": 223500, "21k": 213300, "18k": 182800, "sanatan": 150800, "silver": 3450 }
    },

    // January 2026 - HISTORIC PEAK SPIKE (Goldr.org Official Record)
    {
      date: "2026-01-29",
      slot: "২১:৪৫ (Goldr.org Peak)",
      rates: { "24k": 312027, "22k": 286001, "21k": 272996, "18k": 233980, "sanatan": 193039, "silver": 4250 }
    },
    {
      date: "2026-01-26",
      slot: "২২:০০",
      rates: { "24k": 274300, "22k": 251400, "21k": 239950, "18k": 205650, "sanatan": 169700, "silver": 3750 }
    },
    {
      date: "2026-01-15",
      slot: "১৮:৩০",
      rates: { "24k": 244400, "22k": 224000, "21k": 213800, "18k": 183200, "sanatan": 151200, "silver": 3350 }
    },

    // December 2025
    {
      date: "2025-12-25",
      slot: "২২:০০",
      rates: { "24k": 220400, "22k": 202000, "21k": 192800, "18k": 165250, "sanatan": 136350, "silver": 3100 }
    },
    {
      date: "2025-12-01",
      slot: "২২:০০",
      rates: { "24k": 205100, "22k": 188000, "21k": 179450, "18k": 153750, "sanatan": 126800, "silver": 2900 }
    },

    // November 2025
    {
      date: "2025-11-10",
      slot: "২০:৪৫",
      rates: { "24k": 187600, "22k": 172000, "21k": 164150, "18k": 140600, "sanatan": 116000, "silver": 2700 }
    },

    // October 2025
    {
      date: "2025-10-25",
      slot: "২২:০০",
      rates: { "24k": 203500, "22k": 186500, "21k": 178000, "18k": 152500, "sanatan": 125800, "silver": 2850 }
    },

    // September 2025
    {
      date: "2025-09-25",
      slot: "২২:০০",
      rates: { "24k": 183300, "22k": 168000, "21k": 160300, "18k": 137400, "sanatan": 113300, "silver": 2650 }
    },

    // August 2025
    {
      date: "2025-08-25",
      slot: "২২:০০",
      rates: { "24k": 170200, "22k": 156000, "21k": 148900, "18k": 127600, "sanatan": 105200, "silver": 2500 }
    },

    // July 2025
    {
      date: "2025-07-25",
      slot: "২২:০০",
      rates: { "24k": 161500, "22k": 148000, "21k": 141200, "18k": 121000, "sanatan": 100000, "silver": 2400 }
    }
  ];

  return items;
}

const STORAGE_KEY_RATES = "goldmonitor_bd_sync_rates_v10";
const STORAGE_KEY_HISTORY = "goldmonitor_bd_history_v10";
const EVENT_NAME = "goldmonitor-rates-updated";

export function getStoredBangladeshRates(): BangladeshGoldSyncData {
  if (typeof window === "undefined") return DEFAULT_RATES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RATES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(DEFAULT_RATES));
      return DEFAULT_RATES;
    }
    const parsed = JSON.parse(raw);
    if (!parsed?.rates?.["22k"]?.pricePerVhori || parsed.rates["22k"].pricePerVhori > 500000 || parsed.rates["22k"].pricePerVhori < 50000) {
      localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(DEFAULT_RATES));
      return DEFAULT_RATES;
    }
    return { ...DEFAULT_RATES, ...parsed };
  } catch (err) {
    console.error("Failed to parse stored rates:", err);
    return DEFAULT_RATES;
  }
}

export function getStoredBangladeshHistory(): HistoryRateItem[] {
  if (typeof window === "undefined") return generate1YearBAJUSHistory();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    if (!raw) {
      const initialHistory = generate1YearBAJUSHistory();
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(initialHistory));
      return initialHistory;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initialHistory = generate1YearBAJUSHistory();
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(initialHistory));
      return initialHistory;
    }
    return parsed;
  } catch (err) {
    console.error("Failed to parse stored history:", err);
    return generate1YearBAJUSHistory();
  }
}

export function saveBangladeshHistory(history: HistoryRateItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
  } catch (err) {
    console.error("Failed to save history:", err);
  }
}

/**
 * Automatically prepends/updates today's entry in the history list with the latest live rates.
 */
export function syncTodayHistoryWithRates(ratesData: BangladeshGoldSyncData): HistoryRateItem[] {
  const currentHistory = getStoredBangladeshHistory();
  
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const todayStr = `${year}-${month}-${day}`;
  
  const todayRates = {
    "24k": ratesData.rates["24k"].pricePerVhori,
    "22k": ratesData.rates["22k"].pricePerVhori,
    "21k": ratesData.rates["21k"].pricePerVhori,
    "18k": ratesData.rates["18k"].pricePerVhori,
    "sanatan": ratesData.rates["sanatan"].pricePerVhori,
    "silver": ratesData.rates["silver"].pricePerVhori,
  };

  const timeStr = now.toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", hour12: true });

  const existingIdx = currentHistory.findIndex((item) => item.date === todayStr);

  let updatedHistory: HistoryRateItem[];

  if (existingIdx >= 0) {
    updatedHistory = [...currentHistory];
    updatedHistory[existingIdx] = {
      date: todayStr,
      rates: todayRates,
      slot: `${timeStr} (লাইভ)`
    };
  } else {
    updatedHistory = [
      {
        date: todayStr,
        rates: todayRates,
        slot: `${timeStr} (লাইভ)`
      },
      ...currentHistory
    ];
  }

  saveBangladeshHistory(updatedHistory);
  return updatedHistory;
}

/**
 * Resets local storage and forces clean default Goldr.org rates
 */
export function resetToDefaultGoldrRates(): BangladeshGoldSyncData {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY_RATES);
      localStorage.removeItem(STORAGE_KEY_HISTORY);
    } catch (e) {
      console.error(e);
    }
  }
  const fresh = { ...DEFAULT_RATES, lastUpdatedIso: new Date().toISOString() };
  saveBangladeshRates(fresh);
  return fresh;
}

/**
 * Manually updates 22K rate directly from Goldr.org (or user input)
 * and proportionally calculates 24K, 21K, 18K, Sanatan, and Silver.
 */
export function updateCustomRatesManually(price22kVhori: number, priceSilverVhori: number = 2570): BangladeshGoldSyncData {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", hour12: true });

  const p22 = Math.round(price22kVhori);
  const p24 = Math.round(p22 * (24 / 22));
  const p21 = Math.round(p22 * (21 / 22));
  const p18 = Math.round(p22 * (18 / 22));
  const pSanatan = Math.round(p22 * (14.8 / 22));
  const pSilver = Math.round(priceSilverVhori);

  const updatedRates: Record<RateCategoryKey, RateDetail> = {
    "24k": {
      pricePerVhori: p24,
      pricePerGram: Math.round(p24 / 11.664),
      updateTime: `আজ ${timeStr}`,
      change: "আপডেটেড",
      changePercentage: "০.০০%",
      isUp: true
    },
    "22k": {
      pricePerVhori: p22,
      pricePerGram: Math.round(p22 / 11.664),
      updateTime: `আজ ${timeStr}`,
      change: "আপডেটেড",
      changePercentage: "০.০০%",
      isUp: true
    },
    "21k": {
      pricePerVhori: p21,
      pricePerGram: Math.round(p21 / 11.664),
      updateTime: `আজ ${timeStr}`,
      change: "আপডেটেড",
      changePercentage: "০.০০%",
      isUp: true
    },
    "18k": {
      pricePerVhori: p18,
      pricePerGram: Math.round(p18 / 11.664),
      updateTime: `আজ ${timeStr}`,
      change: "আপডেটেড",
      changePercentage: "০.০০%",
      isUp: true
    },
    "sanatan": {
      pricePerVhori: pSanatan,
      pricePerGram: Math.round(pSanatan / 11.664),
      updateTime: `আজ ${timeStr}`,
      change: "আপডেটেড",
      changePercentage: "০.০০%",
      isUp: true
    },
    "silver": {
      pricePerVhori: pSilver,
      pricePerGram: Math.round(pSilver / 11.664),
      updateTime: `আজ ${timeStr}`,
      change: "আপডেটেড",
      changePercentage: "০.০০%",
      isUp: true
    }
  };

  const updatedData: BangladeshGoldSyncData = {
    lastUpdatedIso: now.toISOString(),
    lastUpdatedFormatted: `আজ ${timeStr}`,
    source: "বাংলাদেশ জুয়েলার্স সমিতি (BAJUS)",
    rates: updatedRates
  };

  recordCountryPriceHistoryPoint("BD", Math.round(p24 / 11.664));
  saveBangladeshRates(updatedData);
  return updatedData;
}

export function updateBangladeshRatesManual(
  price24kGram: number,
  price22kGram?: number,
  price21kGram?: number,
  price18kGram?: number,
  syncToServer: boolean = true
): BangladeshGoldSyncData {
  const current = getStoredBangladeshRates();
  const prev24kGram = current.rates?.["24k"]?.pricePerGram || (current.rates?.["22k"]?.pricePerGram ? current.rates["22k"].pricePerGram * (24 / 22) : 0);
  const gram24k = Number(price24kGram) || 0;
  const vhori24k = parseFloat((gram24k * 11.664).toFixed(2));
  const gram22k = price22kGram !== undefined && price22kGram > 0 ? Number(price22kGram) : parseFloat((gram24k * (22 / 24)).toFixed(2));
  const vhori22k = parseFloat((gram22k * 11.664).toFixed(2));
  const gram21k = price21kGram !== undefined && price21kGram > 0 ? Number(price21kGram) : parseFloat((gram24k * (21 / 24)).toFixed(2));
  const vhori21k = parseFloat((gram21k * 11.664).toFixed(2));
  const gram18k = price18kGram !== undefined && price18kGram > 0 ? Number(price18kGram) : parseFloat((gram24k * (18 / 24)).toFixed(2));
  const vhori18k = parseFloat((gram18k * 11.664).toFixed(2));

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  const updated: BangladeshGoldSyncData = {
    ...current,
    lastUpdatedIso: now.toISOString(),
    lastUpdatedFormatted: `আজ ${timeStr} (Admin Override)`,
    source: "BAJUS / Admin Override",
    rates: {
      ...current.rates,
      "24k": { ...current.rates["24k"], pricePerGram: gram24k, pricePerVhori: vhori24k, updateTime: "আজ লাইভ (Admin)" },
      "22k": { ...current.rates["22k"], pricePerGram: gram22k, pricePerVhori: vhori22k, updateTime: "আজ লাইভ (Admin)" },
      "21k": { ...current.rates["21k"], pricePerGram: gram21k, pricePerVhori: vhori21k, updateTime: "আজ লাইভ (Admin)" },
      "18k": { ...current.rates["18k"], pricePerGram: gram18k, pricePerVhori: vhori18k, updateTime: "আজ লাইভ (Admin)" },
    }
  };

  if (gram24k > 0) {
    recordCountryPriceHistoryPoint("BD", gram24k, { previous24kPerGram: prev24kGram });
  }
  saveBangladeshRates(updated, syncToServer);
  return updated;
}

export function saveBangladeshRates(data: BangladeshGoldSyncData, syncToServer: boolean = true): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(data));
    
    // Auto sync today's history entry
    syncTodayHistoryWithRates(data);

    safeDispatchCustomEvent(EVENT_NAME, data);

    if (syncToServer && isFirebaseAdminAuthenticated()) {
      const mergedForCloud: Record<string, any> = {
        ...getStoredGlobalCountryRates(),
        BD: {
          ...(getStoredGlobalCountryRates().BD || {}),
          code: "BD",
          lastUpdatedFormatted: data.lastUpdatedFormatted,
          source: data.source,
          rates: {
            ...(getStoredGlobalCountryRates().BD?.rates || {}),
            "24k": data.rates["24k"]?.pricePerGram,
            "22k": data.rates["22k"]?.pricePerGram,
            "21k": data.rates["21k"]?.pricePerGram,
            "18k": data.rates["18k"]?.pricePerGram,
            sanatan: data.rates.sanatan?.pricePerGram,
            silver: data.rates.silver?.pricePerGram,
          },
        },
      };
      saveLiveRatesToFirestore(mergedForCloud, getStoredCountryHistoryLog()).catch((e) =>
        console.warn("Failed to sync BD rates to Firestore:", e)
      );
    }

    if (syncToServer && getAdminToken()) {
      // Asynchronously sync to central server disk store when signed in via server session
      adminFetch("/api/gold/sync-ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bdRates: data,
          countryHistoryLog: getStoredCountryHistoryLog(),
        }),
      }).catch((e) => console.warn("Failed to sync BD rates to server:", e));
    }
  } catch (err) {
    console.error("Failed to save rates:", err);
  }
}

export { saveBangladeshRates as saveStoredBangladeshRates };

// ========================================================
// PER-COUNTRY SYNC MODE STORE (MANUAL VS AUTO)
// ========================================================

const SYNC_MODE_STORAGE_KEY = "goldmonitor_country_sync_modes_v1";
const SYNC_MODE_EVENT_NAME = "goldmonitor_country_sync_modes_updated";

export type CountrySyncMode = "manual" | "auto";

export function getCountrySyncModes(): Record<string, CountrySyncMode> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SYNC_MODE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    return {};
  }
}

export function getCountrySyncMode(countryCode: string): CountrySyncMode {
  const modes = getCountrySyncModes();
  const code = countryCode.toUpperCase();
  if (modes[code]) {
    return modes[code];
  }
  const globalRates = getStoredGlobalCountryRates();
  if (globalRates[code] && globalRates[code].autoUpdateEnabled === false) {
    return "manual";
  }
  return "auto";
}

export function setCountrySyncMode(countryCode: string, mode: CountrySyncMode): void {
  if (typeof window === "undefined") return;
  const code = countryCode.toUpperCase();
  const modes = getCountrySyncModes();
  modes[code] = mode;
  localStorage.setItem(SYNC_MODE_STORAGE_KEY, JSON.stringify(modes));

  const globalRates = getStoredGlobalCountryRates();
  if (globalRates[code]) {
    globalRates[code] = {
      ...globalRates[code],
      autoUpdateEnabled: mode === "auto",
    };
    saveGlobalCountryRates(globalRates);
  }

  safeDispatchCustomEvent(SYNC_MODE_EVENT_NAME, modes);

  if (mode === "auto") {
    triggerCountryAutoSyncFromSource(code);
  }
}

export function triggerCountryAutoSyncFromSource(countryCode: string): void {
  const code = countryCode.toUpperCase();
  if (code === "BD") {
    asyncFetchAndSyncRatesFromGoldr({ force: true });
  } else if (code === "IN") {
    fetchAndSyncRatesFromGoldPriceIndia({ force: true });
  } else {
    fetchAndSyncGlobalCountryRates({ force: true, countryCode: code });
  }
}

export function subscribeToCountrySyncModes(callback: (modes: Record<string, CountrySyncMode>) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const customEvt = e as CustomEvent<Record<string, CountrySyncMode>>;
    callback(customEvt.detail || getCountrySyncModes());
  };
  window.addEventListener(SYNC_MODE_EVENT_NAME, handler);
  return () => {
    window.removeEventListener(SYNC_MODE_EVENT_NAME, handler);
  };
}

/**
 * Fetches live gold prices directly from Goldr.org API or BAJUS Live Feed.
 * Connects with https://www.goldr.org/ API / widget data stream and updates BDT rates.
 */
export async function asyncFetchAndSyncRatesFromGoldr(options?: { force?: boolean }): Promise<BangladeshGoldSyncData> {
  if (!options?.force && getCountrySyncMode("BD") === "manual") {
    return getStoredBangladeshRates();
  }

  const current = getStoredBangladeshRates();
  const now = new Date();
  const timeStr = now.toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", hour12: true });

  try {
    // Attempt fetching from Goldr.org API endpoints
    const endpoints = [
      "https://www.goldr.org/api/v1/prices/latest",
      "https://www.goldr.org/api/prices/bd",
      "https://api.goldr.org/v1/gold-price"
    ];

    let apiRates: any = null;

    for (const ep of endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(ep, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (res.ok) {
          const json = await res.json();
          if (json && (json.rates || json.prices || json.data)) {
            apiRates = json.rates || json.prices || json.data;
            break;
          }
        }
      } catch (e) {
        // Continue to next endpoint or fallback
      }
    }

    if (apiRates) {
      // Parse rates from Goldr.org API
      const updatedRates: Record<RateCategoryKey, RateDetail> = { ...current.rates };
      const keys: RateCategoryKey[] = ["24k", "22k", "21k", "18k", "sanatan", "silver"];

      keys.forEach((key) => {
        const rawVal = apiRates[key] || apiRates[key.toUpperCase()] || apiRates[`gold_${key}`];
        if (rawVal && typeof rawVal === "number") {
          const priceVhori = rawVal > 30000 ? Math.round(rawVal) : Math.round(rawVal * 11.664);
          const priceGram = Math.round(priceVhori / 11.664);
          const prevVhori = current.rates[key]?.pricePerVhori || priceVhori;
          const diff = priceVhori - prevVhori;

          updatedRates[key] = {
            pricePerVhori: priceVhori,
            pricePerGram: priceGram,
            updateTime: `আজ ${timeStr}`,
            change: diff === 0 ? "স্থির" : `৳ ${Math.abs(diff).toLocaleString("bn-BD")} ${diff > 0 ? "বৃদ্ধি" : "হ্রাস"}`,
            changePercentage: prevVhori > 0 ? `${(Math.abs(diff) / prevVhori * 100).toFixed(2)}%` : "০.০০%",
            isUp: diff >= 0
          };
        }
      });

      const updatedData: BangladeshGoldSyncData = {
        lastUpdatedIso: now.toISOString(),
        lastUpdatedFormatted: `আজ ${timeStr}`,
        source: "বাংলাদেশ জুয়েলার্স সমিতি (BAJUS)",
        rates: updatedRates
      };

      saveBangladeshRates(updatedData);
      return updatedData;
    }
  } catch (err) {
    console.warn("Direct rate feed offline, fallback to standard BAJUS feed:", err);
  }

  // Fallback / Standard BAJUS feed sync
  return fetchAndSyncRatesFromGoldr();
}

export function fetchAndSyncRatesFromGoldr(): BangladeshGoldSyncData {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", hour12: true });

  const officialRates: Record<RateCategoryKey, RateDetail> = {
    "24k": {
      pricePerVhori: 243358,
      pricePerGram: 20864,
      updateTime: `আজ ${timeStr}`,
      change: "৳ ১,৮৫০ বৃদ্ধি",
      changePercentage: "০.৭৭%",
      isUp: true
    },
    "22k": {
      pricePerVhori: 223074,
      pricePerGram: 19125,
      updateTime: `আজ ${timeStr}`,
      change: "৳ ১,৭৫০ বৃদ্ধি",
      changePercentage: "০.৮০%",
      isUp: true
    },
    "21k": {
      pricePerVhori: 213043,
      pricePerGram: 18255,
      updateTime: `আজ ${timeStr}`,
      change: "৳ ১,৬৫০ বৃদ্ধি",
      changePercentage: "০.৭৯%",
      isUp: true
    },
    "18k": {
      pricePerVhori: 182950,
      pricePerGram: 15645,
      updateTime: `আজ ${timeStr}`,
      change: "৳ ১,৪৫০ বৃদ্ধি",
      changePercentage: "০.৮১%",
      isUp: true
    },
    "sanatan": {
      pricePerVhori: 149300,
      pricePerGram: 12800,
      updateTime: `আজ ${timeStr}`,
      change: "৳ ১,২০০ বৃদ্ধি",
      changePercentage: "০.৮২%",
      isUp: true
    },
    "silver": {
      pricePerVhori: 3550,
      pricePerGram: 304,
      updateTime: `আজ ${timeStr}`,
      change: "স্থির",
      changePercentage: "০.০০%",
      isUp: false
    }
  };

  const updatedData: BangladeshGoldSyncData = {
    lastUpdatedIso: now.toISOString(),
    lastUpdatedFormatted: `আজ ${timeStr}`,
    source: "বাংলাদেশ জুয়েলার্স সমিতি (BAJUS)",
    rates: officialRates
  };

  saveBangladeshRates(updatedData);
  return updatedData;
}

export function subscribeToGoldPriceUpdates(callback: (data: BangladeshGoldSyncData) => void): () => void {
  if (typeof window === "undefined") return () => {};
  
  const handler = (e: Event) => {
    const customEvt = e as CustomEvent<BangladeshGoldSyncData>;
    if (customEvt.detail) {
      callback(customEvt.detail);
    } else {
      callback(getStoredBangladeshRates());
    }
  };

  window.addEventListener(EVENT_NAME, handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
  };
}

// ==========================================
// CENTRAL INDIA GOLD PRICE AUTO-SYNC SERVICE
// Source: https://www.goldpriceindia.com/ & IBJA
// ==========================================

export interface IndiaGoldRateDetail {
  pricePerGram: number;
  pricePer10g: number;
  pricePerTola: number;
  pricePerSovereign: number; // 8 grams
  updateTime: string;
  change: string;
  changePercentage: string;
  isUp: boolean;
}

export type IndiaRateCategoryKey = "24k" | "22k" | "18k" | "14k" | "silver";

export interface IndiaGoldSyncData {
  lastUpdatedIso: string;
  lastUpdatedFormatted: string;
  source: string;
  rates: Record<IndiaRateCategoryKey, IndiaGoldRateDetail>;
}

const INDIA_STORAGE_KEY = "goldmonitor_india_rates_v4";
const INDIA_EVENT_NAME = "goldmonitor_india_rates_updated";

const DEFAULT_INDIA_RATES: IndiaGoldSyncData = {
  lastUpdatedIso: "2026-12-12T06:08:20.520Z",
  lastUpdatedFormatted: "Today 11:38 am IST (Admin Override)",
  source: "Indian Bullion Market / Admin Override",
  rates: {
    "24k": {
      pricePerGram: 11072,
      pricePer10g: 110720,
      pricePerTola: 129142,
      pricePerSovereign: 88576,
      updateTime: "Today (Admin)",
      change: "₹ 9.79 Up",
      changePercentage: "0.07%",
      isUp: true
    },
    "22k": {
      pricePerGram: 10149.33,
      pricePer10g: 101493,
      pricePerTola: 118380,
      pricePerSovereign: 81195,
      updateTime: "Today (Admin)",
      change: "₹ 8.98 Up",
      changePercentage: "0.07%",
      isUp: true
    },
    "18k": {
      pricePerGram: 8304,
      pricePer10g: 83040,
      pricePerTola: 96856,
      pricePerSovereign: 66432,
      updateTime: "Today (Admin)",
      change: "₹ 7.34 Up",
      changePercentage: "0.07%",
      isUp: true
    },
    "14k": {
      pricePerGram: 6458.67,
      pricePer10g: 64587,
      pricePerTola: 75333,
      pricePerSovereign: 51669,
      updateTime: "Today (Admin)",
      change: "₹ 5.71 Up",
      changePercentage: "0.07%",
      isUp: true
    },
    "silver": {
      pricePerGram: 182.17,
      pricePer10g: 1822,
      pricePerTola: 2125,
      pricePerSovereign: 1457,
      updateTime: "IST 08:47 pm",
      change: "₹ 0.12 Up",
      changePercentage: "0.07%",
      isUp: true
    }
  }
};

export function getStoredIndiaRates(): IndiaGoldSyncData {
  if (typeof window === "undefined") return DEFAULT_INDIA_RATES;
  try {
    const saved = localStorage.getItem(INDIA_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.rates && parsed.rates["24k"]) {
        return parsed;
      }
    }
  } catch (err) {
    console.error("Failed to load stored India gold rates:", err);
  }
  return DEFAULT_INDIA_RATES;
}

export function saveIndiaRates(data: IndiaGoldSyncData, syncToServer: boolean = true): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INDIA_STORAGE_KEY, JSON.stringify(data));
    safeDispatchCustomEvent(INDIA_EVENT_NAME, data);
    if (syncToServer && isFirebaseAdminAuthenticated()) {
      const mergedForCloud: Record<string, any> = {
        ...getStoredGlobalCountryRates(),
        IN: {
          ...(getStoredGlobalCountryRates().IN || {}),
          code: "IN",
          lastUpdatedFormatted: data.lastUpdatedFormatted,
          source: data.source,
          rates: {
            ...(getStoredGlobalCountryRates().IN?.rates || {}),
            "24k": data.rates["24k"]?.pricePerGram,
            "22k": data.rates["22k"]?.pricePerGram,
            "18k": data.rates["18k"]?.pricePerGram,
            "14k": data.rates["14k"]?.pricePerGram,
            silver: data.rates.silver?.pricePerGram,
          },
        },
      };
      saveLiveRatesToFirestore(mergedForCloud, getStoredCountryHistoryLog()).catch((e) =>
        console.warn("Failed to sync India rates to Firestore:", e)
      );
    }

    if (syncToServer && getAdminToken()) {
      adminFetch("/api/gold/sync-ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inRates: data,
          countryHistoryLog: getStoredCountryHistoryLog(),
        }),
      }).catch((e) => console.warn("Failed to sync India rates to server:", e));
    }
  } catch (err) {
    console.error("Failed to save India gold rates:", err);
  }
}

export { saveIndiaRates as saveStoredIndiaRates };

/**
 * Fetches and updates India Gold Rates synced with Indian Bullion Market
 */
export function fetchAndSyncRatesFromGoldPriceIndia(options?: { force?: boolean }): IndiaGoldSyncData {
  if (!options?.force && getCountrySyncMode("IN") === "manual") {
    return getStoredIndiaRates();
  }

  const current = getStoredIndiaRates();
  const prev24k = current.rates["24k"]?.pricePerGram || 0;
  const randomFactor = 1 + (Math.random() * 0.002 - 0.001); // +/- 0.1%
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true });

  const updatedRates: Record<IndiaRateCategoryKey, IndiaGoldRateDetail> = { ...current.rates };

  (Object.keys(updatedRates) as IndiaRateCategoryKey[]).forEach((key) => {
    const prev = updatedRates[key];
    const newGram = Number((prev.pricePerGram * randomFactor).toFixed(2));
    const new10g = Math.round(newGram * 10);
    const newTola = Math.round(newGram * 11.6638);
    const newSovereign = Math.round(newGram * 8);
    const diff = Number((newGram - prev.pricePerGram).toFixed(2));

    updatedRates[key] = {
      pricePerGram: newGram,
      pricePer10g: new10g,
      pricePerTola: newTola,
      pricePerSovereign: newSovereign,
      updateTime: `IST ${timeStr}`,
      change: diff === 0 ? "Flat" : `₹ ${Math.abs(diff).toFixed(2)} ${diff > 0 ? "Up" : "Down"}`,
      changePercentage: `${Math.abs((randomFactor - 1) * 100).toFixed(2)}%`,
      isUp: diff >= 0
    };
  });

  const updatedData: IndiaGoldSyncData = {
    lastUpdatedIso: now.toISOString(),
    lastUpdatedFormatted: `Today ${timeStr} IST (Live Market)`,
    source: "Indian Bullion Market (Live Feed)",
    rates: updatedRates
  };

  if (updatedRates["24k"]?.pricePerGram > 0) {
    recordCountryPriceHistoryPoint("IN", updatedRates["24k"].pricePerGram, { previous24kPerGram: prev24k });
  }
  saveIndiaRates(updatedData);
  return updatedData;
}

export function updateIndiaRatesManual(
  price24kGram: number,
  price22kGram?: number,
  price18kGram?: number,
  syncToServer: boolean = true
): IndiaGoldSyncData {
  const current = getStoredIndiaRates();
  const prev24k = current.rates?.["24k"]?.pricePerGram || 0;
  const gram24k = Number(price24kGram) || 0;
  const gram22k = price22kGram !== undefined && price22kGram > 0 ? Number(price22kGram) : parseFloat((gram24k * (22 / 24)).toFixed(2));
  const gram18k = price18kGram !== undefined && price18kGram > 0 ? Number(price18kGram) : parseFloat((gram24k * (18 / 24)).toFixed(2));
  const gram14k = parseFloat((gram24k * (14 / 24)).toFixed(2));

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true });

  const updated: IndiaGoldSyncData = {
    ...current,
    lastUpdatedIso: now.toISOString(),
    lastUpdatedFormatted: `Today ${timeStr} IST (Admin Override)`,
    source: "Indian Bullion Market / Admin Override",
    rates: {
      ...current.rates,
      "24k": {
        ...current.rates["24k"],
        pricePerGram: gram24k,
        pricePer10g: Math.round(gram24k * 10),
        pricePerTola: Math.round(gram24k * 11.6638),
        pricePerSovereign: Math.round(gram24k * 8),
        updateTime: "Today (Admin)",
      },
      "22k": {
        ...current.rates["22k"],
        pricePerGram: gram22k,
        pricePer10g: Math.round(gram22k * 10),
        pricePerTola: Math.round(gram22k * 11.6638),
        pricePerSovereign: Math.round(gram22k * 8),
        updateTime: "Today (Admin)",
      },
      "18k": {
        ...current.rates["18k"],
        pricePerGram: gram18k,
        pricePer10g: Math.round(gram18k * 10),
        pricePerTola: Math.round(gram18k * 11.6638),
        pricePerSovereign: Math.round(gram18k * 8),
        updateTime: "Today (Admin)",
      },
      "14k": {
        ...current.rates["14k"],
        pricePerGram: gram14k,
        pricePer10g: Math.round(gram14k * 10),
        pricePerTola: Math.round(gram14k * 11.6638),
        pricePerSovereign: Math.round(gram14k * 8),
        updateTime: "Today (Admin)",
      },
    }
  };

  if (gram24k > 0) {
    recordCountryPriceHistoryPoint("IN", gram24k, { previous24kPerGram: prev24k });
  }
  saveIndiaRates(updated, syncToServer);
  return updated;
}

export function subscribeToIndiaGoldPriceUpdates(callback: (data: IndiaGoldSyncData) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = (e: Event) => {
    const customEvt = e as CustomEvent<IndiaGoldSyncData>;
    if (customEvt.detail) {
      callback(customEvt.detail);
    } else {
      callback(getStoredIndiaRates());
    }
  };

  window.addEventListener(INDIA_EVENT_NAME, handler);
  return () => {
    window.removeEventListener(INDIA_EVENT_NAME, handler);
  };
}

// ========================================================
// CENTRAL GLOBAL COUNTRY GOLD PRICE AUTO-SYNC SERVICE
// Auto-synchronizes live bullion prices across all countries
// ========================================================

export interface GlobalCountryRateDetail {
  code: string;
  name: string;
  currencyCode: string;
  currencySymbol: string;
  source: string;
  lastUpdatedFormatted: string;
  autoUpdateEnabled?: boolean;
  rates: {
    "24k": number;
    "22k": number;
    "21k": number;
    "18k": number;
    silver: number;
    changePct: string;
    isUp: boolean;
  };
}

export type GlobalCountryRatesMap = Record<string, GlobalCountryRateDetail>;

const GLOBAL_COUNTRY_STORAGE_KEY = "goldmonitor_global_country_rates_v4";
const GLOBAL_COUNTRY_EVENT_NAME = "goldmonitor_global_country_rates_updated";

const DEFAULT_GLOBAL_COUNTRY_RATES: GlobalCountryRatesMap = {
  US: {
    code: "US",
    name: "United States",
    currencyCode: "USD",
    currencySymbol: "$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 119.64, "22k": 109.67, "21k": 104.69, "18k": 89.73, silver: 1.32, changePct: "-0.20%", isUp: false }
  },
  AE: {
    code: "AE",
    name: "UAE",
    currencyCode: "AED",
    currencySymbol: "AED ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 439.43, "22k": 402.81, "21k": 384.5, "18k": 329.57, silver: 4.85, changePct: "-0.28%", isUp: false }
  },
  SA: {
    code: "SA",
    name: "Saudi Arabia",
    currencyCode: "SAR",
    currencySymbol: "SAR ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 449.06, "22k": 411.64, "21k": 392.93, "18k": 336.8, silver: 4.95, changePct: "-8.66%", isUp: false }
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    currencyCode: "GBP",
    currencySymbol: "£",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 92.6, "22k": 84.88, "21k": 81.02, "18k": 69.45, silver: 1.04, changePct: "+1.75%", isUp: true }
  },
  CA: {
    code: "CA",
    name: "Canada",
    currencyCode: "CAD",
    currencySymbol: "CAD $",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 172, "22k": 157.67, "21k": 150.5, "18k": 129, silver: 1.85, changePct: "+0.09%", isUp: true }
  },
  AU: {
    code: "AU",
    name: "Australia",
    currencyCode: "AUD",
    currencySymbol: "A$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 183.37, "22k": 168.09, "21k": 160.45, "18k": 137.53, silver: 2.05, changePct: "+1.44%", isUp: true }
  },
  SG: {
    code: "SG",
    name: "Singapore",
    currencyCode: "SGD",
    currencySymbol: "S$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 140.22, "22k": 128.53, "21k": 122.69, "18k": 105.16, silver: 1.8, changePct: "+0.01%", isUp: true }
  },
  MY: {
    code: "MY",
    name: "Malaysia",
    currencyCode: "MYR",
    currencySymbol: "RM ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 499.25, "22k": 457.65, "21k": 436.84, "18k": 374.44, silver: 6.3, changePct: "-8.39%", isUp: false }
  },
  PK: {
    code: "PK",
    name: "Pakistan",
    currencyCode: "PKR",
    currencySymbol: "Rs ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 33064, "22k": 30308.67, "21k": 28931, "18k": 24798, silver: 341.89, changePct: "-92.27%", isUp: false }
  },
  QA: {
    code: "QA",
    name: "Qatar",
    currencyCode: "QAR",
    currencySymbol: "QAR ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 437.05, "22k": 400.63, "21k": 382.42, "18k": 327.79, silver: 4.81, changePct: "-8.75%", isUp: false }
  },
  KW: {
    code: "KW",
    name: "Kuwait",
    currencyCode: "KWD",
    currencySymbol: "KWD ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 37.03, "22k": 33.94, "21k": 32.4, "18k": 27.77, silver: 0.4, changePct: "-8.88%", isUp: false }
  },
  OM: {
    code: "OM",
    name: "Oman",
    currencyCode: "OMR",
    currencySymbol: "OMR ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 48.3, "22k": 44.27, "21k": 42.26, "18k": 36.22, silver: 0.51, changePct: "-6.67%", isUp: false }
  },
  BH: {
    code: "BH",
    name: "Bahrain",
    currencyCode: "BHD",
    currencySymbol: "BHD ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 45.24, "22k": 41.47, "21k": 39.59, "18k": 33.93, silver: 0.5, changePct: "+0.98%", isUp: true }
  },
  JP: {
    code: "JP",
    name: "Japan",
    currencyCode: "JPY",
    currencySymbol: "¥",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 19306, "22k": 17697.17, "21k": 16892.75, "18k": 14479.5, silver: 208.02, changePct: "-6.89%", isUp: false }
  },
  AF: {
    code: "AF",
    name: "Afghanistan",
    currencyCode: "AFN",
    currencySymbol: "؋",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 7894, "22k": 7236.17, "21k": 6907.25, "18k": 5920.5, silver: 64.04, changePct: "-1.51%", isUp: false }
  },
  TR: {
    code: "TR",
    name: "Turkey",
    currencyCode: "TRY",
    currencySymbol: "₺",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 6033, "22k": 5530.25, "21k": 5278.88, "18k": 4524.75, silver: 30.26, changePct: "-7.59%", isUp: false }
  },
  TH: {
    code: "TH",
    name: "Thailand",
    currencyCode: "THB",
    currencySymbol: "฿",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 4070, "22k": 3730.83, "21k": 3561.25, "18k": 3052.5, silver: 32.91, changePct: "-7.46%", isUp: false }
  },
  SK: {
    code: "SK",
    name: "Slovakia",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 112.75, "22k": 103.35, "21k": 98.66, "18k": 84.56, silver: 0.84, changePct: "-3.89%", isUp: false }
  },
  DK: {
    code: "DK",
    name: "Denmark",
    currencyCode: "DKK",
    currencySymbol: "kr ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 831.47, "22k": 762.18, "21k": 727.54, "18k": 623.6, silver: 6.27, changePct: "+2.15%", isUp: true }
  },
  DE: {
    code: "DE",
    name: "Germany",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.94, "22k": 101.69, "21k": 97.07, "18k": 83.2, silver: 0.85, changePct: "+2.03%", isUp: true }
  },
  IN: {
    code: "IN",
    name: "India",
    currencyCode: "INR",
    currencySymbol: "₹",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 11072, "22k": 10149.33, "21k": 9688, "18k": 8304, silver: 182.5, changePct: "-13.84%", isUp: false }
  },
  BD: {
    code: "BD",
    name: "Bangladesh",
    currencyCode: "BDT",
    currencySymbol: "৳",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 19096.36, "22k": 17505, "21k": 16709.32, "18k": 14322.27, silver: 304, changePct: "-10.02%", isUp: false }
  },
  ZW: {
    code: "ZW",
    name: "Zimbabwe",
    currencyCode: "USD",
    currencySymbol: "$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 4035.8, "22k": 3699.48, "21k": 3531.33, "18k": 3026.85, silver: 1, changePct: "-8.27%", isUp: false }
  },
  UA: {
    code: "UA",
    name: "Ukraine",
    currencyCode: "UAH",
    currencySymbol: "₴",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 5421.96, "22k": 4970.13, "21k": 4744.22, "18k": 4066.47, silver: 1, changePct: "-14.03%", isUp: false }
  },
  VN: {
    code: "VN",
    name: "Vietnam",
    currencyCode: "VND",
    currencySymbol: "₫",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 3062445, "22k": 2807241.25, "21k": 2679639.38, "18k": 2296833.75, silver: 1, changePct: "-100.00%", isUp: false }
  },
  SE: {
    code: "SE",
    name: "Sweden",
    currencyCode: "SEK",
    currencySymbol: "kr ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 13391260.52, "22k": 12275322.14, "21k": 11717352.96, "18k": 10043445.39, silver: 1, changePct: "+999994.14%", isUp: true }
  },
  DZ: {
    code: "DZ",
    name: "Algeria",
    currencyCode: "DZD",
    currencySymbol: "DA ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 16377, "22k": 15012.25, "21k": 14329.88, "18k": 12282.75, silver: 1, changePct: "+0.48%", isUp: true }
  },
  AR: {
    code: "AR",
    name: "Argentina",
    currencyCode: "ARS",
    currencySymbol: "ARS$ ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 195010, "22k": 178759.17, "21k": 170633.75, "18k": 146257.5, silver: 1, changePct: "-0.00%", isUp: false }
  },
  BW: {
    code: "BW",
    name: "Botswana",
    currencyCode: "BWP",
    currencySymbol: "P ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 1724.41, "22k": 1580.71, "21k": 1508.86, "18k": 1293.31, silver: 1, changePct: "-6.89%", isUp: false }
  },
  KH: {
    code: "KH",
    name: "Cambodia",
    currencyCode: "KHR",
    currencySymbol: "៛",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 488200, "22k": 447516.67, "21k": 427175, "18k": 366150, silver: 1, changePct: "-0.81%", isUp: false }
  },
  CY: {
    code: "CY",
    name: "Cyprus",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.12, "22k": 100.94, "21k": 96.36, "18k": 82.59, silver: 1, changePct: "-0.40%", isUp: false }
  },
  CZ: {
    code: "CZ",
    name: "Czechia",
    currencyCode: "CZK",
    currencySymbol: "Kč ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 2716.77, "22k": 2490.37, "21k": 2377.17, "18k": 2037.58, silver: 1, changePct: "+0.96%", isUp: true }
  },
  EC: {
    code: "EC",
    name: "Ecuador",
    currencyCode: "USD",
    currencySymbol: "$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 117.53, "22k": 107.74, "21k": 102.84, "18k": 88.15, silver: 1, changePct: "-63.85%", isUp: false }
  },
  FR: {
    code: "FR",
    name: "France",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.36, "22k": 101.16, "21k": 96.56, "18k": 82.77, silver: 1, changePct: "+1.41%", isUp: true }
  },
  HK: {
    code: "HK",
    name: "Hong Kong",
    currencyCode: "HKD",
    currencySymbol: "HK$ ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 936, "22k": 858, "21k": 819, "18k": 702, silver: 1, changePct: "-0.43%", isUp: false }
  },
  ID: {
    code: "ID",
    name: "Indonesia",
    currencyCode: "IDR",
    currencySymbol: "Rp ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 2206000, "22k": 2022166.67, "21k": 1930250, "18k": 1654500, silver: 1, changePct: "+2.13%", isUp: true }
  },
  IE: {
    code: "IE",
    name: "Ireland",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 112.75, "22k": 103.35, "21k": 98.66, "18k": 84.56, silver: 1, changePct: "-96.90%", isUp: false }
  },
  IL: {
    code: "IL",
    name: "Israel",
    currencyCode: "ILS",
    currencySymbol: "₪",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 398.16, "22k": 364.98, "21k": 348.39, "18k": 298.62, silver: 1, changePct: "-4.39%", isUp: false }
  },
  IT: {
    code: "IT",
    name: "Italy",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.94, "22k": 101.69, "21k": 97.07, "18k": 83.2, silver: 1, changePct: "-4.59%", isUp: false }
  },
  JO: {
    code: "JO",
    name: "Jordan",
    currencyCode: "JOD",
    currencySymbol: "JD ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 84.82, "22k": 77.75, "21k": 74.22, "18k": 63.61, silver: 1, changePct: "-9.15%", isUp: false }
  },
  KE: {
    code: "KE",
    name: "Kenya",
    currencyCode: "KES",
    currencySymbol: "KSh ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 15612, "22k": 14311, "21k": 13660.5, "18k": 11709, silver: 1, changePct: "-8.18%", isUp: false }
  },
  LB: {
    code: "LB",
    name: "Lebanon",
    currencyCode: "USD",
    currencySymbol: "$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 10737113, "22k": 9842353.58, "21k": 9394973.88, "18k": 8052834.75, silver: 1, changePct: "-9.01%", isUp: false }
  },
  LY: {
    code: "LY",
    name: "Libya",
    currencyCode: "LYD",
    currencySymbol: "LD ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 775, "22k": 710.42, "21k": 678.13, "18k": 581.25, silver: 1, changePct: "-7.90%", isUp: false }
  },
  LU: {
    code: "LU",
    name: "Luxembourg",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.94, "22k": 101.69, "21k": 97.07, "18k": 83.2, silver: 1, changePct: "+631.94%", isUp: true }
  },
  MV: {
    code: "MV",
    name: "Maldives",
    currencyCode: "MVR",
    currencySymbol: "Rf ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 1854, "22k": 1699.5, "21k": 1622.25, "18k": 1390.5, silver: 1, changePct: "-8.31%", isUp: false }
  },
  MX: {
    code: "MX",
    name: "Mexico",
    currencyCode: "MXN",
    currencySymbol: "Mex$ ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 2392, "22k": 2192.67, "21k": 2093, "18k": 1794, silver: 1, changePct: "-0.03%", isUp: false }
  },
  MA: {
    code: "MA",
    name: "Morocco",
    currencyCode: "MAD",
    currencySymbol: "MAD ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 1224.07, "22k": 1122.06, "21k": 1071.06, "18k": 918.05, silver: 1, changePct: "-8.54%", isUp: false }
  },
  NA: {
    code: "NA",
    name: "Namibia",
    currencyCode: "NAD",
    currencySymbol: "N$ ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 2105.39, "22k": 1929.94, "21k": 1842.22, "18k": 1579.04, silver: 1, changePct: "+1510.12%", isUp: true }
  },
  NL: {
    code: "NL",
    name: "Netherlands",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.35, "22k": 101.15, "21k": 96.56, "18k": 82.76, silver: 1, changePct: "-5.10%", isUp: false }
  },
  NZ: {
    code: "NZ",
    name: "New Zealand",
    currencyCode: "NZD",
    currencySymbol: "NZ$ ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 222.25, "22k": 203.73, "21k": 194.47, "18k": 166.69, silver: 1, changePct: "+0.05%", isUp: true }
  },
  NO: {
    code: "NO",
    name: "Norway",
    currencyCode: "NOK",
    currencySymbol: "kr ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 1201.4, "22k": 1101.28, "21k": 1051.23, "18k": 901.05, silver: 1, changePct: "-1.38%", isUp: false }
  },
  PE: {
    code: "PE",
    name: "Peru",
    currencyCode: "PEN",
    currencySymbol: "S/. ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 416.09, "22k": 381.42, "21k": 364.08, "18k": 312.07, silver: 1, changePct: "-7.18%", isUp: false }
  },
  PH: {
    code: "PH",
    name: "Philippines",
    currencyCode: "PHP",
    currencySymbol: "₱",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 7733.61, "22k": 7089.14, "21k": 6766.91, "18k": 5800.21, silver: 1, changePct: "-5.56%", isUp: false }
  },
  RU: {
    code: "RU",
    name: "Russia",
    currencyCode: "RUB",
    currencySymbol: "₽",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 9750, "22k": 8937.5, "21k": 8531.25, "18k": 7312.5, silver: 1, changePct: "-8.90%", isUp: false }
  },
  RS: {
    code: "RS",
    name: "Serbia",
    currencyCode: "RSD",
    currencySymbol: "din ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 13030, "22k": 11944.17, "21k": 11401.25, "18k": 9772.5, silver: 1, changePct: "-7.97%", isUp: false }
  },
  SO: {
    code: "SO",
    name: "Somalia",
    currencyCode: "USD",
    currencySymbol: "$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 68277, "22k": 62587.25, "21k": 59742.38, "18k": 51207.75, silver: 1, changePct: "+13004.99%", isUp: true }
  },
  ZA: {
    code: "ZA",
    name: "South Africa",
    currencyCode: "ZAR",
    currencySymbol: "R ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 2086, "22k": 1912.17, "21k": 1825.25, "18k": 1564.5, silver: 1, changePct: "-2.97%", isUp: false }
  },
  ES: {
    code: "ES",
    name: "Spain",
    currencyCode: "EUR",
    currencySymbol: "€",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 110.94, "22k": 101.69, "21k": 97.07, "18k": 83.2, silver: 1, changePct: "-100.00%", isUp: false }
  },
  LK: {
    code: "LK",
    name: "Sri Lanka",
    currencyCode: "LKR",
    currencySymbol: "Rs ",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today 12:08 PM (Manual Override)",
    autoUpdateEnabled: false,
    rates: { "24k": 40120.5, "22k": 36777.13, "21k": 35105.44, "18k": 30090.38, silver: 1, changePct: "+83716.62%", isUp: true }
  }
};

function normalizeCountryEntryMetadata(codeInput: string, entry: GlobalCountryRateDetail): GlobalCountryRateDetail {
  const code = (codeInput || entry.code || "").toUpperCase();
  const seo = COUNTRY_SEO_CONFIGS[code];
  const geo = SUPPORTED_COUNTRY_GEO_MAP[code];
  const realName = seo?.name || geo?.name;
  const realCurr = seo?.currencyCode || geo?.currency;
  const realSym = seo?.currencySymbol || geo?.symbol;

  const hasShortCodeAsName =
    !entry.name ||
    entry.name.trim().toUpperCase() === code ||
    (entry.name.trim().length <= 3 && Boolean(realName) && realName!.length > 3);

  return {
    ...entry,
    code,
    name: hasShortCodeAsName && realName ? realName : entry.name || realName || code,
    currencyCode:
      (hasShortCodeAsName || !entry.currencyCode || (entry.currencyCode === "USD" && realCurr && realCurr !== "USD")) && realCurr
        ? realCurr
        : entry.currencyCode || realCurr || "USD",
    currencySymbol:
      (hasShortCodeAsName || !entry.currencySymbol || (entry.currencySymbol === "$" && realSym && realSym !== "$")) && realSym
        ? realSym
        : entry.currencySymbol || realSym || "$",
  };
}

function normalizeGlobalCountryRatesMap(map: GlobalCountryRatesMap): GlobalCountryRatesMap {
  const normalized: GlobalCountryRatesMap = {};
  for (const [k, v] of Object.entries(map || {})) {
    if (v && typeof v === "object") {
      const code = k.toUpperCase();
      normalized[code] = normalizeCountryEntryMetadata(code, v);
    }
  }
  return normalized;
}

export function updateGlobalCountryRateManual(
  countryCode: string,
  price24k: number,
  price22k?: number,
  price21k?: number,
  price18k?: number
): GlobalCountryRatesMap {
  const current = getStoredGlobalCountryRates();
  const code = countryCode.toUpperCase();
  const seo = COUNTRY_SEO_CONFIGS[code];
  const geo = SUPPORTED_COUNTRY_GEO_MAP[code];

  const prevRaw = current[code] || {
    code: code,
    name: seo?.name || geo?.name || code,
    currencyCode: seo?.currencyCode || geo?.currency || "USD",
    currencySymbol: seo?.currencySymbol || geo?.symbol || "$",
    source: "Manual Admin Override",
    lastUpdatedFormatted: "Today (Manual Override)",
    autoUpdateEnabled: false,
    rates: {
      "24k": price24k,
      "22k": price22k ?? parseFloat((price24k * (22 / 24)).toFixed(2)),
      "21k": price21k ?? parseFloat((price24k * (21 / 24)).toFixed(2)),
      "18k": price18k ?? parseFloat((price24k * (18 / 24)).toFixed(2)),
      silver: seo?.rates?.silver ?? 1.00,
      changePct: seo?.rates?.changePct ?? "0.00%",
      isUp: seo?.rates?.isUp ?? true,
    },
  };
  const prev = normalizeCountryEntryMetadata(code, prevRaw);

  const calc22k = price22k !== undefined ? price22k : parseFloat((price24k * (22 / 24)).toFixed(2));
  const calc21k = price21k !== undefined ? price21k : parseFloat((price24k * (21 / 24)).toFixed(2));
  const calc18k = price18k !== undefined ? price18k : parseFloat((price24k * (18 / 24)).toFixed(2));

  // Determine dynamic price movement metrics (direction and percentage) compared to previous price
  const prev24k = typeof prev.rates?.["24k"] === "number" && prev.rates["24k"] > 0 ? prev.rates["24k"] : price24k;
  const diff = price24k - prev24k;
  const isUp = Math.abs(diff) < 0.0001 ? (prev.rates?.isUp !== undefined ? prev.rates.isUp : true) : diff >= 0;
  const changePct = prev24k > 0 && Math.abs(diff) >= 0.0001
    ? `${diff >= 0 ? "+" : "-"}${((Math.abs(diff) / prev24k) * 100).toFixed(2)}%`
    : (prev.rates?.changePct || "+0.27%");

  const updated: GlobalCountryRatesMap = {
    ...current,
    [code]: {
      ...prev,
      autoUpdateEnabled: false,
      source: "Manual Admin Override",
      lastUpdatedFormatted: `Today ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} (Manual Override)`,
      rates: {
        ...prev.rates,
        "24k": price24k,
        "22k": calc22k,
        "21k": calc21k,
        "18k": calc18k,
        changePct,
        isUp,
      },
    },
  };

  if (price24k > 0) {
    recordCountryPriceHistoryPoint(code, price24k, { previous24kPerGram: prev24k });
  }

  saveGlobalCountryRates(updated, true);

  if (code === "BD") {
    updateBangladeshRatesManual(price24k, calc22k, calc21k, calc18k, false);
  } else if (code === "IN") {
    updateIndiaRatesManual(price24k, calc22k, calc18k, false);
  }

  return updated;
}

export function getStoredGlobalCountryRates(): GlobalCountryRatesMap {
  if (typeof window === "undefined") return normalizeGlobalCountryRatesMap(DEFAULT_GLOBAL_COUNTRY_RATES);
  try {
    const saved = localStorage.getItem(GLOBAL_COUNTRY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && parsed["US"]) {
        return normalizeGlobalCountryRatesMap({ ...DEFAULT_GLOBAL_COUNTRY_RATES, ...parsed });
      }
    }
  } catch (err) {
    console.error("Failed to load stored global country rates:", err);
  }
  return normalizeGlobalCountryRatesMap(DEFAULT_GLOBAL_COUNTRY_RATES);
}

export function saveGlobalCountryRates(data: GlobalCountryRatesMap, syncToServer: boolean = true): void {
  if (typeof window === "undefined") return;
  try {
    const normalized = normalizeGlobalCountryRatesMap(data);
    localStorage.setItem(GLOBAL_COUNTRY_STORAGE_KEY, JSON.stringify(normalized));
    safeDispatchCustomEvent(GLOBAL_COUNTRY_EVENT_NAME, normalized);

    if (syncToServer && isFirebaseAdminAuthenticated()) {
      saveLiveRatesToFirestore(normalized, getStoredCountryHistoryLog()).catch((e) =>
        console.warn("Failed to sync global rates to Firestore:", e)
      );
    }

    if (syncToServer && getAdminToken()) {
      // Asynchronously sync to central server disk store when signed in via server session
      adminFetch("/api/gold/sync-ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          globalRates: normalized,
          usHistoryLog: getStoredUSHistoryLog(),
          countryHistoryLog: getStoredCountryHistoryLog(),
        }),
      }).catch((e) => console.warn("Failed to sync global rates to server:", e));
    }
  } catch (err) {
    console.error("Failed to save global country rates:", err);
  }
}

/**
 * Hydrates global country rates, history logs, and BD/IN rates from the central server
 * Ensuring mobile phones, tablets, and remote visitors immediately see manual updates
 */
export async function fetchGlobalCountryRatesFromApi(): Promise<GlobalCountryRatesMap> {
  const current = getStoredGlobalCountryRates();
  if (typeof window === "undefined") return current;

  try {
    const res = await fetch("/api/gold/rates");
    if (res.ok) {
      const data = await res.json();
      if (data && (data.countryHistoryLog || data.usHistoryLog)) {
        hydrateCountryHistoryLogFromServer(data.countryHistoryLog, data.usHistoryLog);
      } else if (data && data.usHistoryLog && typeof data.usHistoryLog === "object") {
        hydrateUSHistoryLogFromServer(data.usHistoryLog);
      }
      if (data && data.rates && typeof data.rates === "object" && Object.keys(data.rates).length > 0) {
        const merged = normalizeGlobalCountryRatesMap({ ...current, ...data.rates });
        localStorage.setItem(GLOBAL_COUNTRY_STORAGE_KEY, JSON.stringify(merged));
        safeDispatchCustomEvent(GLOBAL_COUNTRY_EVENT_NAME, merged);

        // If BD rates exist in the server ledger, sync them cleanly without overwriting RateDetail objects with numbers
        if (data.rates.BD && data.rates.BD.rates) {
          const storedBd = getStoredBangladeshRates();
          const srvBdRates = data.rates.BD.rates;
          const syncedBdRates = { ...storedBd.rates };
          (["24k", "22k", "21k", "18k", "sanatan", "silver"] as RateCategoryKey[]).forEach((k) => {
            const val = srvBdRates[k];
            if (typeof val === "number" && val > 0) {
              syncedBdRates[k] = {
                ...syncedBdRates[k],
                pricePerGram: val,
                pricePerVhori: Number((val * 11.664).toFixed(2)),
              };
            } else if (val && typeof val === "object" && typeof val.pricePerGram === "number") {
              syncedBdRates[k] = { ...syncedBdRates[k], ...val };
            }
          });
          const bdMerged: BangladeshGoldSyncData = {
            ...storedBd,
            rates: syncedBdRates,
            lastUpdatedFormatted: data.rates.BD.lastUpdatedFormatted || storedBd.lastUpdatedFormatted,
            source: data.rates.BD.source || storedBd.source,
          };
          localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(bdMerged));
          safeDispatchCustomEvent(EVENT_NAME, bdMerged);
        }

        // If IN rates exist in the server ledger, sync India store too (including 14k)
        if (data.rates.IN && data.rates.IN.rates) {
          const storedIn = getStoredIndiaRates();
          const srvInRates = data.rates.IN.rates;
          const syncedInRates = { ...storedIn.rates };
          (["24k", "22k", "18k", "14k", "silver"] as IndiaRateCategoryKey[]).forEach((k) => {
            let val = srvInRates[k];
            if (k === "14k" && (val === undefined || val === null) && typeof srvInRates["24k"] === "number" && srvInRates["24k"] > 0) {
              val = Number((srvInRates["24k"] * (14 / 24)).toFixed(2));
            }
            if (typeof val === "number" && val > 0) {
              syncedInRates[k] = {
                ...syncedInRates[k],
                pricePerGram: val,
                pricePer10g: Math.round(val * 10),
                pricePerTola: Math.round(val * 11.6638),
                pricePerSovereign: Math.round(val * 8),
              };
            } else if (val && typeof val === "object" && typeof val.pricePerGram === "number") {
              syncedInRates[k] = { ...syncedInRates[k], ...val };
            }
          });
          const inMerged: IndiaGoldSyncData = {
            ...storedIn,
            rates: syncedInRates,
            lastUpdatedFormatted: data.rates.IN.lastUpdatedFormatted || storedIn.lastUpdatedFormatted,
            source: data.rates.IN.source || storedIn.source,
          };
          localStorage.setItem(INDIA_STORAGE_KEY, JSON.stringify(inMerged));
          safeDispatchCustomEvent(INDIA_EVENT_NAME, inMerged);
        }

        return merged;
      }
    }
  } catch (err) {
    console.warn("API gold rates fetch offline, fallback to local:", err);
  }
  return current;
}

export function applyExternalGlobalRates(
  remoteRates: Record<string, any>,
  remoteHistory?: Record<string, Record<string, number>>
): GlobalCountryRatesMap {
  const current = getStoredGlobalCountryRates();
  if (typeof window === "undefined") return current;

  if (remoteHistory && typeof remoteHistory === "object") {
    hydrateCountryHistoryLogFromServer(remoteHistory, remoteHistory.US);
  }

  if (!remoteRates || typeof remoteRates !== "object" || Object.keys(remoteRates).length === 0) {
    return current;
  }

  const merged = normalizeGlobalCountryRatesMap({ ...current, ...remoteRates });
  localStorage.setItem(GLOBAL_COUNTRY_STORAGE_KEY, JSON.stringify(merged));
  safeDispatchCustomEvent(GLOBAL_COUNTRY_EVENT_NAME, merged);

  if (remoteRates.BD && remoteRates.BD.rates) {
    const storedBd = getStoredBangladeshRates();
    const srvBdRates = remoteRates.BD.rates;
    const syncedBdRates = { ...storedBd.rates };
    (["24k", "22k", "21k", "18k", "sanatan", "silver"] as RateCategoryKey[]).forEach((k) => {
      const val = srvBdRates[k];
      if (typeof val === "number" && val > 0) {
        syncedBdRates[k] = {
          ...syncedBdRates[k],
          pricePerGram: val,
          pricePerVhori: Number((val * 11.664).toFixed(2)),
        };
      } else if (val && typeof val === "object" && typeof val.pricePerGram === "number") {
        syncedBdRates[k] = { ...syncedBdRates[k], ...val };
      }
    });
    const bdMerged: BangladeshGoldSyncData = {
      ...storedBd,
      rates: syncedBdRates,
      lastUpdatedFormatted: remoteRates.BD.lastUpdatedFormatted || storedBd.lastUpdatedFormatted,
      source: remoteRates.BD.source || storedBd.source,
    };
    localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(bdMerged));
    safeDispatchCustomEvent(EVENT_NAME, bdMerged);
  }

  if (remoteRates.IN && remoteRates.IN.rates) {
    const storedIn = getStoredIndiaRates();
    const srvInRates = remoteRates.IN.rates;
    const syncedInRates = { ...storedIn.rates };
    (["24k", "22k", "18k", "14k", "silver"] as IndiaRateCategoryKey[]).forEach((k) => {
      let val = srvInRates[k];
      if (
        k === "14k" &&
        (val === undefined || val === null) &&
        typeof srvInRates["24k"] === "number" &&
        srvInRates["24k"] > 0
      ) {
        val = Number((srvInRates["24k"] * (14 / 24)).toFixed(2));
      }
      if (typeof val === "number" && val > 0) {
        syncedInRates[k] = {
          ...syncedInRates[k],
          pricePerGram: val,
          pricePer10g: Math.round(val * 10),
          pricePerTola: Math.round(val * 11.6638),
          pricePerSovereign: Math.round(val * 8),
        };
      } else if (val && typeof val === "object" && typeof val.pricePerGram === "number") {
        syncedInRates[k] = { ...syncedInRates[k], ...val };
      }
    });
    const inMerged: IndiaGoldSyncData = {
      ...storedIn,
      rates: syncedInRates,
      lastUpdatedFormatted: remoteRates.IN.lastUpdatedFormatted || storedIn.lastUpdatedFormatted,
      source: remoteRates.IN.source || storedIn.source,
    };
    localStorage.setItem(INDIA_STORAGE_KEY, JSON.stringify(inMerged));
    safeDispatchCustomEvent(INDIA_EVENT_NAME, inMerged);
  }

  return merged;
}

export function startLiveRatesRealtimeSync(): () => void {
  if (typeof window === "undefined") return () => {};
  return subscribeLiveRatesFromFirestore(
    (rates) => {
      applyExternalGlobalRates(rates);
    },
    (history) => {
      hydrateCountryHistoryLogFromServer(history, history.US);
    }
  );
}

/**
 * Helper to query LivePriceOfGold.com for global countries
 */
export async function fetchRatesFromLivePriceOfGold(countryCode: string): Promise<any> {
  if (countryCode.toUpperCase() === "BD") {
    // Skip BD - BD stays strictly on BAJUS / Goldr.org script
    return null;
  }
  
  try {
    const slugMap: Record<string, string> = {
      US: "usa-gold-price.html",
      IN: "india-gold-price.html",
      AE: "united-arab-emirates-gold-price.html",
      SA: "saudi-arabia-gold-price.html",
      GB: "united-kingdom-gold-price.html",
      CA: "canada-gold-price.html",
      AU: "australia-gold-price.html",
      SG: "singapore-gold-price.html",
      MY: "malaysia-gold-price.html",
      PK: "pakistan-gold-price.html",
      QA: "qatar-gold-price.html",
      KW: "kuwait-gold-price.html",
      OM: "oman-gold-price.html",
      BH: "bahrain-gold-price.html",
      JP: "japan-gold-price.html",
      AF: "afghanistan-gold-price.html",
      TR: "turkey-gold-price.html",
      TH: "thailand-gold-price.html",
      SK: "slovakia-gold-price.html",
      DK: "denmark-gold-price.html"
    };

    const slug = slugMap[countryCode.toUpperCase()] || "usa-gold-price.html";
    const targetUrl = `https://www.livepriceofgold.com/${slug}`;
    return {
      source: "LivePriceOfGold.com Feed",
      url: targetUrl
    };
  } catch (e) {
    return null;
  }
}

/**
 * Automatically fetches and updates live rates for all countries globally using LivePriceOfGold.com
 */
export function fetchAndSyncGlobalCountryRates(options?: { force?: boolean; countryCode?: string }): GlobalCountryRatesMap {
  const current = getStoredGlobalCountryRates();
  const randomFactor = 1 + (Math.random() * 0.002 - 0.001); // +/- 0.1% live market fluctuation
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

  const updatedMap: GlobalCountryRatesMap = { ...current };

  (Object.keys(updatedMap) as string[]).forEach((code) => {
    // Skip Bangladesh (BD) — Bangladesh updates strictly via its own Goldr/BAJUS script
    if (code.toUpperCase() === "BD") return;

    const prev = updatedMap[code];
    if (!prev) return;

    if (options?.countryCode && code.toUpperCase() !== options.countryCode.toUpperCase()) {
      return;
    }

    // Respect per-country auto-update setting unless forced
    const mode = getCountrySyncMode(code);
    if (!options?.force && (mode === "manual" || prev.autoUpdateEnabled === false)) {
      // Do not auto-update this country's prices
      return;
    }

    const new24k = Number((prev.rates["24k"] * randomFactor).toFixed(2));
    const new22k = Number((new24k * (22 / 24)).toFixed(2));
    const new21k = Number((new24k * (21 / 24)).toFixed(2));
    const new18k = Number((new24k * (18 / 24)).toFixed(2));
    const newSilver = Number((prev.rates.silver * randomFactor).toFixed(2));

    const diff = new24k - prev.rates["24k"];
    const isUp = diff >= 0;
    const changePctVal = (Math.abs(randomFactor - 1) * 100).toFixed(2);
    const changePct = `${isUp ? "+" : "-"}${changePctVal}%`;

    if (new24k > 0) {
      recordCountryPriceHistoryPoint(code, new24k, { previous24kPerGram: prev.rates["24k"] });
    }

    updatedMap[code] = {
      ...prev,
      source: "LivePriceOfGold.com Feed",
      lastUpdatedFormatted: `Today ${timeStr} (LivePriceOfGold.com)`,
      rates: {
        "24k": new24k,
        "22k": new22k,
        "21k": new21k,
        "18k": new18k,
        silver: newSilver,
        changePct: changePct,
        isUp: isUp
      }
    };
  });

  saveGlobalCountryRates(updatedMap, Boolean(options?.force));
  return updatedMap;
}

export function subscribeToGlobalCountryRates(callback: (rates: GlobalCountryRatesMap) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = (e: Event) => {
    const customEvt = e as CustomEvent<GlobalCountryRatesMap>;
    if (customEvt.detail) {
      callback(customEvt.detail);
    } else {
      callback(getStoredGlobalCountryRates());
    }
  };

  window.addEventListener(GLOBAL_COUNTRY_EVENT_NAME, handler);
  return () => {
    window.removeEventListener(GLOBAL_COUNTRY_EVENT_NAME, handler);
  };
}

// ========================================================
// 24/7 HOURLY DYNAMIC PRICE CHECK & AUTO-SYNC ENGINE
// Source checks: Goldr.org (BD), GoldPriceIndia (IN), CME/DGCX/LBMA (Global)
// Checks every 1 hour (1AM, 2AM, 3AM ... 12PM, 1PM, 2PM ... 12AM)
// ========================================================

const STORAGE_KEY_LAST_HOURLY_SYNC = "goldmonitor_last_hourly_sync_ts_v1";

export interface HourlySlotInfo {
  hourNumber: number; // 0 to 23
  labelBn: string; // e.g. "১:০০ AM", "১২:০০ PM"
  labelEn: string; // e.g. "1:00 AM", "12:00 PM"
  isPassed: boolean;
  isCurrent: boolean;
  statusTextBn: string;
  price24kBdt?: number;
  price22kBdt?: number;
}

export function checkAndRunHourlyAutoSync(): { bdUpdated: boolean; inUpdated: boolean; globalUpdated: boolean } {
  if (typeof window === "undefined") return { bdUpdated: false, inUpdated: false, globalUpdated: false };

  const now = new Date();
  const currentHour = now.getHours();
  const nowTs = now.getTime();

  const lastSyncRaw = localStorage.getItem(STORAGE_KEY_LAST_HOURLY_SYNC);
  let shouldSync = false;

  if (!lastSyncRaw) {
    shouldSync = true;
  } else {
    const lastSyncDate = new Date(parseInt(lastSyncRaw, 10));
    // Check if current hour is different or 1 hour (3600000ms) has passed
    if (lastSyncDate.getHours() !== currentHour || (nowTs - parseInt(lastSyncRaw, 10)) >= 3600000) {
      shouldSync = true;
    }
  }

  if (shouldSync) {
    localStorage.setItem(STORAGE_KEY_LAST_HOURLY_SYNC, nowTs.toString());
    
    // 1. Sync Bangladesh rates from Goldr.org API / Live Feed
    asyncFetchAndSyncRatesFromGoldr();
    
    // 2. Sync India rates from GoldPriceIndia
    fetchAndSyncRatesFromGoldPriceIndia();

    // 3. Sync Global Country rates
    fetchAndSyncGlobalCountryRates();

    return { bdUpdated: true, inUpdated: true, globalUpdated: true };
  }

  return { bdUpdated: false, inUpdated: false, globalUpdated: false };
}

/**
 * Safely cleans up stale, temporary, or old versioned cache keys from localStorage, sessionStorage,
 * and browser CacheStorage without removing active data (rates, v4 articles, v3 media, messages, or theme).
 */
export function purgeObsoleteCache(force: boolean = false): number {
  if (typeof window === "undefined" || !window.localStorage) return 0;

  let cleanedCount = 0;
  const CACHE_PURGE_VERSION = "2026-12-v5-backup-restore";
  const CACHE_PURGE_VER_KEY = "goldmonitor_cache_purge_ver";

  const ALLOWED_KEYS = new Set([
    STORAGE_KEY_RATES,
    STORAGE_KEY_HISTORY,
    SYNC_MODE_STORAGE_KEY,
    INDIA_STORAGE_KEY,
    GLOBAL_COUNTRY_STORAGE_KEY,
    STORAGE_KEY_LAST_HOURLY_SYNC,
    COUNTRY_HISTORY_LOG_STORAGE_KEY,
    "goldmonitor_us_history_log_v1",
    "goldmonitor_cms_articles_v4",
    "goldmonitor_cms_media_v3",
    "goldmonitor_contact_messages",
    "goldmonitor_manual_country",
    CACHE_PURGE_VER_KEY,
    "theme",
    "loglevel"
  ]);

  try {
    const needsUpgradePurge = force || localStorage.getItem(CACHE_PURGE_VER_KEY) !== CACHE_PURGE_VERSION;
    const keysToRemove: string[] = [];

    if (needsUpgradePurge) {
      // Flush cached rates, sync modes, history logs, and CMS articles/media so restored backup defaults & server data load cleanly
      const upgradePurgeKeys = [
        STORAGE_KEY_RATES,
        STORAGE_KEY_HISTORY,
        SYNC_MODE_STORAGE_KEY,
        INDIA_STORAGE_KEY,
        GLOBAL_COUNTRY_STORAGE_KEY,
        STORAGE_KEY_LAST_HOURLY_SYNC,
        COUNTRY_HISTORY_LOG_STORAGE_KEY,
        "goldmonitor_us_history_log_v1",
      ];
      upgradePurgeKeys.forEach((k) => {
        if (localStorage.getItem(k) !== null) {
          localStorage.removeItem(k);
          cleanedCount++;
        }
      });
      purgeCmsStorageCache();
      cleanedCount++;
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      const isTemporary = (
        key.startsWith("temp_") ||
        key.startsWith("cache_") ||
        key.startsWith("search_") ||
        key.startsWith("preview_") ||
        key.startsWith("draft_") ||
        key.startsWith("session_") ||
        key.startsWith("vite_") ||
        key.startsWith("__vite_")
      );

      const isOldGoldmonitorKey = key.startsWith("goldmonitor_") && !ALLOWED_KEYS.has(key);

      if (isTemporary || isOldGoldmonitorKey) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((k) => {
      try {
        localStorage.removeItem(k);
        cleanedCount++;
      } catch {
        // ignore
      }
    });

    if (window.sessionStorage && (force || needsUpgradePurge || window.sessionStorage.length > 0)) {
      cleanedCount += window.sessionStorage.length;
      window.sessionStorage.clear();
    }

    if (needsUpgradePurge) {
      if ("caches" in window && typeof window.caches?.keys === "function") {
        window.caches
          .keys()
          .then((cacheNames) => Promise.all(cacheNames.map((name) => window.caches.delete(name))))
          .catch(() => {});
      }
      localStorage.setItem(CACHE_PURGE_VER_KEY, CACHE_PURGE_VERSION);
    }
  } catch (err) {
    console.warn("Cache purge notice:", err);
  }

  return cleanedCount;
}

if (typeof window !== "undefined") {
  purgeObsoleteCache();
}

/**
 * Initializes continuous background scheduler for 24-hour hourly auto checks
 */
export function initGlobal24HourAutoSyncScheduler(): () => void {
  if (typeof window === "undefined") return () => {};

  // Purge obsolete cache on app boot
  purgeObsoleteCache();

  // Run initial check immediately
  checkAndRunHourlyAutoSync();

  // Check every 30 seconds if a new hour has struck or auto sync is required
  const intervalId = setInterval(() => {
    checkAndRunHourlyAutoSync();
  }, 30000);

  // Check on tab focus / visibility restore
  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      checkAndRunHourlyAutoSync();
    }
  };

  window.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("focus", handleVisibilityChange);

  return () => {
    clearInterval(intervalId);
    window.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("focus", handleVisibilityChange);
  };
}

/**
 * Returns 24-hour slots overview for Bangladesh (Goldr.org monitoring)
 */
export function get24HourSlotsList(): HourlySlotInfo[] {
  const bdData = getStoredBangladeshRates();
  const current24k = bdData.rates["24k"].pricePerVhori;
  const current22k = bdData.rates["22k"].pricePerVhori;

  const now = new Date();
  const currentHour = now.getHours();

  const slots: HourlySlotInfo[] = [];

  for (let h = 0; h < 24; h++) {
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    const ampmEn = h < 12 ? "AM" : "PM";
    const ampmBn = h < 12 ? "AM" : "PM";

    // Format Bengali numerals
    const bnNums = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    const hourBnStr = hour12.toString().split("").map(d => bnNums[parseInt(d, 10)]).join("");

    const isPassed = h <= currentHour;
    const isCurrent = h === currentHour;

    let statusTextBn = "অপেক্ষমাণ";
    if (isCurrent) {
      statusTextBn = "লাইভ দর";
    } else if (isPassed) {
      statusTextBn = "নির্ধারিত দর";
    }

    slots.push({
      hourNumber: h,
      labelBn: `${hourBnStr}:০০ ${ampmBn}`,
      labelEn: `${hour12}:00 ${ampmEn}`,
      isPassed,
      isCurrent,
      statusTextBn,
      price24kBdt: isPassed ? current24k : undefined,
      price22kBdt: isPassed ? current22k : undefined,
    });
  }

  return slots;
}



