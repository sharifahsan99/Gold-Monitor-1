import React, { useState, useEffect } from "react";
import { initialCountries } from "../data";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { CountryData, getFlagEmoji } from "../types";
import { 
  Radio, RefreshCw, Search, Edit3, Save, X, Lock, Unlock, 
  Globe, CheckCircle2, Sliders, ArrowUpRight, Coins
} from "lucide-react";
import { 
  getStoredBangladeshRates, 
  fetchAndSyncRatesFromGoldr, 
  subscribeToGoldPriceUpdates, 
  BangladeshGoldSyncData,
  getStoredGlobalCountryRates,
  updateGlobalCountryRateManual,
  updateBangladeshRatesManual,
  updateIndiaRatesManual,
  subscribeToGlobalCountryRates,
  getCountrySyncMode,
  setCountrySyncMode,
  CountrySyncMode
} from "../lib/goldPriceSync";

interface GoldPriceManagerProps {
  onNavigateToScreen: (screenId: string) => void;
}

// Consolidate all monitored countries across initialCountries, COUNTRY_SEO_CONFIGS, and stored global rates
const parseNumericRate = (val: any, fallback: number = 0): number => {
  if (typeof val === "number" && !isNaN(val)) return val;
  if (!val) return fallback;
  const cleaned = String(val).replace(/,/g, "").match(/[0-9]+(\.[0-9]+)?/);
  if (cleaned && cleaned[0]) {
    const parsed = parseFloat(cleaned[0]);
    return isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
};

const getAllMonitoredCountries = (): CountryData[] => {
  const globalRates = getStoredGlobalCountryRates();
  const mapByCode: Record<string, CountryData> = {};

  // 1. Populate initialCountries
  initialCountries.forEach((c) => {
    mapByCode[c.code] = { ...c };
  });

  // 2. Merge COUNTRY_SEO_CONFIGS
  Object.keys(COUNTRY_SEO_CONFIGS).forEach((code) => {
    const seo = COUNTRY_SEO_CONFIGS[code];
    if (!mapByCode[code]) {
      const p24 = parseNumericRate((seo.rates as any)?.p24k || (seo.rates as any)?.["24k"] || 0);
      const p22 = parseNumericRate((seo.rates as any)?.p22k || (seo.rates as any)?.["22k"] || (p24 > 0 ? (p24 * 22) / 24 : 0));
      const p21 = parseNumericRate((seo.rates as any)?.p21k || (seo.rates as any)?.["21k"] || (p24 > 0 ? (p24 * 21) / 24 : 0));
      const p18 = parseNumericRate((seo.rates as any)?.p18k || (seo.rates as any)?.["18k"] || (p24 > 0 ? (p24 * 18) / 24 : 0));
      const silver = parseNumericRate((seo.rates as any)?.silver || 0);

      mapByCode[code] = {
        code: seo.code,
        name: seo.name,
        currency: seo.currencyCode,
        symbol: seo.currencySymbol,
        prices: {
          "24K": p24,
          "22K": p22,
          "21K": p21,
          "18K": p18,
          Silver: silver,
        },
        status: "ACTIVE",
        trendPercent: 0.5,
        source: seo.marketInfo?.exchange || "National Central Bank",
        visitors: 1500,
        revenue: 600,
      };
    }
  });

  // 3. Override with live stored global rates
  Object.keys(globalRates).forEach((code) => {
    const synced = globalRates[code];
    if (synced && synced.rates) {
      const existing = mapByCode[code] || {
        code: synced.code || code,
        name: synced.name || code,
        currency: synced.currencyCode || "USD",
        symbol: synced.currencySymbol || "$",
        prices: {
          "24K": parseNumericRate(synced.rates["24k"]),
          "22K": parseNumericRate(synced.rates["22k"]),
          "21K": parseNumericRate(synced.rates["21k"]),
          "18K": parseNumericRate(synced.rates["18k"]),
          Silver: parseNumericRate(synced.rates.silver || 1.0),
        },
        status: "ACTIVE",
        trendPercent: 0.5,
        source: synced.source || "Live Feed",
        visitors: 1000,
        revenue: 400,
      };

      mapByCode[code] = {
        ...existing,
        name: synced.name || existing.name,
        currency: synced.currencyCode || existing.currency,
        symbol: synced.currencySymbol || existing.symbol,
        prices: {
          ...existing.prices,
          "24K": parseNumericRate(synced.rates["24k"], existing.prices["24K"]),
          "22K": parseNumericRate(synced.rates["22k"], existing.prices["22K"]),
          "21K": parseNumericRate(synced.rates["21k"], existing.prices["21K"]),
          "18K": parseNumericRate(synced.rates["18k"], existing.prices["18K"]),
          Silver: parseNumericRate(synced.rates.silver, existing.prices["Silver"] || 1.0),
        },
        source: synced.source || existing.source,
      };
    }
  });

  return Object.values(mapByCode).sort((a, b) => a.name.localeCompare(b.name));
};

export default function GoldPriceManager({ onNavigateToScreen }: GoldPriceManagerProps) {
  const [countries, setCountries] = useState<CountryData[]>(getAllMonitoredCountries);
  
  // Target country manual editor states
  const [selectedCountryCode, setSelectedCountryCode] = useState("BD");
  const [customPrice24K, setCustomPrice24K] = useState<number | string>(20864);
  const [customPrice22K, setCustomPrice22K] = useState<number | string>(19125);
  const [customPrice21K, setCustomPrice21K] = useState<number | string>(18255);
  const [customPrice18K, setCustomPrice18K] = useState<number | string>(15645);
  const [syncMode, setSyncModeState] = useState<CountrySyncMode>("manual");
  
  // Search & Filters
  const [countrySearchQuery, setCountrySearchQuery] = useState("");
  const [ledgerSearchQuery, setLedgerSearchQuery] = useState("");

  // Inline editing in table row
  const [editingRowCode, setEditingRowCode] = useState<string | null>(null);
  const [rowEdit24K, setRowEdit24K] = useState<number | string>("");
  const [rowEdit22K, setRowEdit22K] = useState<number | string>("");
  const [rowEdit21K, setRowEdit21K] = useState<number | string>("");
  const [rowEdit18K, setRowEdit18K] = useState<number | string>("");

  const [toast, setToast] = useState<string | null>(null);

  // Live Auto-Sync State for Admin
  const [syncData, setSyncData] = useState<BangladeshGoldSyncData>(() => getStoredBangladeshRates());
  const [isSyncing, setIsSyncing] = useState(false);
  const [nextSyncSeconds, setNextSyncSeconds] = useState(3450);

  // Refresh country list whenever stored rates change
  const refreshCountries = () => {
    setCountries(getAllMonitoredCountries());
  };

  useEffect(() => {
    const unsubBd = subscribeToGoldPriceUpdates((updated) => {
      setSyncData(updated);
      refreshCountries();
    });
    const unsubGlobal = subscribeToGlobalCountryRates(() => {
      refreshCountries();
    });

    return () => {
      unsubBd();
      unsubGlobal();
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNextSyncSeconds((prev) => (prev <= 1 ? 3600 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Update editor input fields whenever selectedCountryCode changes
  useEffect(() => {
    const target = countries.find((c) => c.code === selectedCountryCode);
    if (target) {
      const p24 = target.prices["24K"];
      const p22 = target.prices["22K"] || parseFloat((p24 * (22 / 24)).toFixed(2));
      const p21 = target.prices["21K"] || parseFloat((p24 * (21 / 24)).toFixed(2));
      const p18 = target.prices["18K"] || parseFloat((p24 * (18 / 24)).toFixed(2));

      setCustomPrice24K(p24);
      setCustomPrice22K(p22);
      setCustomPrice21K(p21);
      setCustomPrice18K(p18);
      setSyncModeState(getCountrySyncMode(selectedCountryCode));
    }
  }, [selectedCountryCode, countries]);

  // Handle 24K price change in editor with auto-calc of 22K, 21K, 18K
  const handle24KChange = (valStr: string) => {
    setCustomPrice24K(valStr);
    const val = parseFloat(valStr);
    if (!isNaN(val) && val > 0) {
      setCustomPrice22K(parseFloat((val * (22 / 24)).toFixed(2)));
      setCustomPrice21K(parseFloat((val * (21 / 24)).toFixed(2)));
      setCustomPrice18K(parseFloat((val * (18 / 24)).toFixed(2)));
    }
  };

  const handleManualSync = () => {
    setIsSyncing(true);
    triggerToast("Syncing latest live rates globally...");
    setTimeout(() => {
      const updated = fetchAndSyncRatesFromGoldr();
      setSyncData(updated);
      setIsSyncing(false);
      setNextSyncSeconds(3600);
      refreshCountries();
      triggerToast("✅ Live market rates auto-synchronized successfully!");
    }, 1200);
  };

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Main Save Price Override Handler
  const handleUpdatePrice = () => {
    const p24 = typeof customPrice24K === "string" ? parseFloat(customPrice24K) : customPrice24K;
    const p22 = typeof customPrice22K === "string" ? parseFloat(customPrice22K) : customPrice22K;
    const p21 = typeof customPrice21K === "string" ? parseFloat(customPrice21K) : customPrice21K;
    const p18 = typeof customPrice18K === "string" ? parseFloat(customPrice18K) : customPrice18K;

    if (isNaN(p24) || p24 <= 0) {
      triggerToast("⚠️ Please enter a valid positive 24K gold price.");
      return;
    }

    const calc22 = !isNaN(p22) && p22 > 0 ? p22 : parseFloat((p24 * (22 / 24)).toFixed(2));
    const calc21 = !isNaN(p21) && p21 > 0 ? p21 : parseFloat((p24 * (21 / 24)).toFixed(2));
    const calc18 = !isNaN(p18) && p18 > 0 ? p18 : parseFloat((p24 * (18 / 24)).toFixed(2));

    // 1. Update global country rates store
    updateGlobalCountryRateManual(selectedCountryCode, p24, calc22, calc21, calc18);

    // 2. Set per-country sync mode (manual override vs auto-sync)
    setCountrySyncMode(selectedCountryCode, syncMode);

    // 3. Refresh local component list
    refreshCountries();

    const matchedCountry = countries.find((c) => c.code === selectedCountryCode);
    const countryName = matchedCountry ? matchedCountry.name : selectedCountryCode;
    triggerToast(`✅ Dynamic override published for ${countryName} (${selectedCountryCode}) across live site!`);
  };

  // Start inline row editing
  const handleStartRowEdit = (c: CountryData) => {
    setEditingRowCode(c.code);
    const p24 = c.prices["24K"];
    setRowEdit24K(p24);
    setRowEdit22K(c.prices["22K"] || parseFloat((p24 * (22 / 24)).toFixed(2)));
    setRowEdit21K(c.prices["21K"] || parseFloat((p24 * (21 / 24)).toFixed(2)));
    setRowEdit18K(c.prices["18K"] || parseFloat((p24 * (18 / 24)).toFixed(2)));
  };

  // Save inline row editing
  const handleSaveRowEdit = (code: string) => {
    const p24 = typeof rowEdit24K === "string" ? parseFloat(rowEdit24K) : rowEdit24K;
    const p22 = typeof rowEdit22K === "string" ? parseFloat(rowEdit22K) : rowEdit22K;
    const p21 = typeof rowEdit21K === "string" ? parseFloat(rowEdit21K) : rowEdit21K;
    const p18 = typeof rowEdit18K === "string" ? parseFloat(rowEdit18K) : rowEdit18K;

    if (isNaN(p24) || p24 <= 0) {
      triggerToast("⚠️ Enter a valid positive price.");
      return;
    }

    const calc22 = !isNaN(p22) && p22 > 0 ? p22 : parseFloat((p24 * (22 / 24)).toFixed(2));
    const calc21 = !isNaN(p21) && p21 > 0 ? p21 : parseFloat((p24 * (21 / 24)).toFixed(2));
    const calc18 = !isNaN(p18) && p18 > 0 ? p18 : parseFloat((p24 * (18 / 24)).toFixed(2));

    updateGlobalCountryRateManual(code, p24, calc22, calc21, calc18);
    setCountrySyncMode(code, "manual");
    setEditingRowCode(null);
    refreshCountries();

    const matched = countries.find((c) => c.code === code);
    triggerToast(`✅ Live site rates updated for ${matched ? matched.name : code}!`);
  };

  // Filter countries for dropdown selection
  const filteredDropdownCountries = countries.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
      c.currency.toLowerCase().includes(countrySearchQuery.toLowerCase())
  );

  // Filter countries for Global Price Ledger table
  const filteredLedgerCountries = countries.filter(
    (c) =>
      c.name.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
      c.currency.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
      c.source.toLowerCase().includes(ledgerSearchQuery.toLowerCase())
  );

  const selectedCountry = countries.find((c) => c.code === selectedCountryCode);

  return (
    <div className="bg-slate-900 text-slate-100 font-sans min-h-screen pb-16">
      {/* Toast banner */}
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-amber-500 text-slate-950 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border border-amber-400/40 animate-in fade-in slide-in-from-top-4 font-bold text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Sidebar navigation */}
      <aside className="fixed left-0 top-0 h-screen z-40 flex flex-col p-4 w-64 bg-slate-950 border-r border-slate-800 shrink-0">
        <div className="mb-8 px-3 py-3 border-b border-slate-800/80">
          <h1 className="text-xl text-amber-400 font-black tracking-tight flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            <span>GoldMonitor</span>
          </h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Admin Price Console</p>
        </div>
        <nav className="flex-1 space-y-1.5">
          {[
            { id: "Dashboard Overview", icon: "dashboard", target: "analytics" },
            { id: "Manual Price Editor", icon: "monitoring", active: true, target: "price_manager" },
            { id: "Market News Feed", icon: "newspaper", target: "news" },
            { id: "API & Automation", icon: "api", target: "automation" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.target) onNavigateToScreen(item.target);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all text-xs font-bold rounded-xl cursor-pointer ${
                item.active
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
              }`}
            >
              <span className="material-symbols-outlined text-sm">{item.icon}</span>
              <span>{item.id}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-800 pt-4 space-y-1">
          <button 
            onClick={() => onNavigateToScreen("prices")}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-400 hover:bg-slate-800 hover:text-white rounded-xl text-xs font-bold text-left cursor-pointer transition-colors"
          >
            <ArrowUpRight className="w-4 h-4 text-amber-400" />
            <span>View Live Site</span>
          </button>
          <button 
            onClick={() => onNavigateToScreen("login")}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-400 hover:bg-slate-800 hover:text-white rounded-xl text-xs font-bold text-left cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-sm">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content body */}
      <main className="ml-64">
        {/* Top Header Nav */}
        <header className="sticky top-0 z-30 flex justify-between items-center w-full px-8 py-4 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <span>Manual Price Editor &amp; Global Rates Control</span>
              <span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-bold">
                {countries.length} Countries Live
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Real-time dynamic price synchronization across all website country pages</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                refreshCountries();
                triggerToast("Synced state from local storage engine.");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors rounded-xl text-xs font-bold flex items-center gap-2 border border-slate-700 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span>Refresh Ledger</span>
            </button>
          </div>
        </header>

        {/* Content Container */}
        <div className="p-8 space-y-6">

          {/* Admin Live Auto-Sync Control Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-emerald-500/10 border border-amber-500/30 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black uppercase tracking-wider text-amber-300">
                    Live Global &amp; BAJUS Auto-Sync Engine
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    24/7 Hourly Auto Check
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-medium mt-1">
                  Last Sync: <span className="font-bold text-white">{syncData.lastUpdatedFormatted}</span> • Source: {syncData.source}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-amber-500/20">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Next Auto-Sync</span>
                <span className="text-sm font-mono font-bold text-amber-400">
                  {Math.floor(nextSyncSeconds / 60).toString().padStart(2, "0")}:{(nextSyncSeconds % 60).toString().padStart(2, "0")} min
                </span>
              </div>

              <button
                onClick={handleManualSync}
                disabled={isSyncing}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 text-xs font-black px-4 py-2.5 rounded-xl shadow transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isSyncing ? "Syncing Feed..." : "Sync All Feeds Now"}</span>
              </button>
            </div>
          </div>
          
          {/* Top Control Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Target Country Pages</span>
              <span className="text-2xl font-black font-mono text-amber-400 mt-1 block">{countries.length} <span className="text-xs text-slate-500 font-normal">Active Pages</span></span>
            </div>
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Manual Overrides Locked</span>
              <span className="text-2xl font-black font-mono text-emerald-400 mt-1 block">
                {countries.filter(c => getCountrySyncMode(c.code) === "manual").length} <span className="text-xs text-slate-500 font-normal">Countries</span>
              </span>
            </div>
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Auto-Syncing API Feeds</span>
              <span className="text-2xl font-black font-mono text-blue-400 mt-1 block">
                {countries.filter(c => getCountrySyncMode(c.code) === "auto").length} <span className="text-xs text-slate-500 font-normal">Countries</span>
              </span>
            </div>
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Live Site Dynamic Status</span>
              <span className="text-sm font-bold text-emerald-400 flex items-center gap-1.5 mt-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Synchronized Live
              </span>
            </div>
          </div>

          {/* Main Grid: Global Price Ledger & Manual Price Editor */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Global Price Ledger Table (8 Cols) */}
            <div className="lg:col-span-8 bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/80">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-amber-400" />
                    <span>Global Price Ledger ({filteredLedgerCountries.length} Countries)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Click "Edit" on any row or select a target country on the right to update live rates</p>
                </div>

                {/* Search Bar for Table */}
                <div className="relative min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text"
                    placeholder="Filter country or currency..."
                    value={ledgerSearchQuery}
                    onChange={(e) => setLedgerSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                  />
                  {ledgerSearchQuery && (
                    <button 
                      onClick={() => setLedgerSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-900/80 text-slate-400 text-[10px] font-black uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-5 py-3.5 font-bold">Country &amp; Code</th>
                      <th className="px-4 py-3.5 font-bold">24K Rate</th>
                      <th className="px-4 py-3.5 font-bold">22K Rate</th>
                      <th className="px-4 py-3.5 font-bold">21K Rate</th>
                      <th className="px-4 py-3.5 font-bold">18K Rate</th>
                      <th className="px-4 py-3.5 font-bold">Sync Mode</th>
                      <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {filteredLedgerCountries.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-slate-400 font-medium">
                          No country found matching "{ledgerSearchQuery}".
                        </td>
                      </tr>
                    ) : (
                      filteredLedgerCountries.map((c) => {
                        const isEditingThisRow = editingRowCode === c.code;
                        const mode = getCountrySyncMode(c.code);
                        const isSelectedInEditor = selectedCountryCode === c.code;

                        return (
                          <tr 
                            key={c.code} 
                            className={`transition-colors ${
                              isSelectedInEditor 
                                ? "bg-amber-500/10 border-l-2 border-l-amber-400" 
                                : "hover:bg-slate-900/50"
                            }`}
                          >
                            {/* Country Name & Code */}
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <span className="text-xl shrink-0">{getFlagEmoji(c.code)}</span>
                                <div>
                                  <span className="font-extrabold text-white block leading-tight">
                                    {c.name}
                                    <span className="text-[10px] font-mono text-amber-400 ml-1 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                      {c.code}
                                    </span>
                                  </span>
                                  <span className="text-[10px] text-slate-400 mt-0.5 block font-medium">
                                    {c.currency} ({c.symbol}) • {c.source}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* 24K Rate */}
                            <td className="px-4 py-3.5 font-mono text-xs font-bold text-white">
                              {isEditingThisRow ? (
                                <input
                                  type="number"
                                  step="any"
                                  value={rowEdit24K}
                                  onChange={(e) => setRowEdit24K(e.target.value)}
                                  className="w-20 bg-slate-900 border border-amber-500 rounded px-2 py-1 text-xs text-amber-300 font-bold focus:outline-none"
                                />
                              ) : (
                                <span>{c.symbol} {typeof c.prices["24K"] === "number" ? c.prices["24K"].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : c.prices["24K"]}</span>
                              )}
                            </td>

                            {/* 22K Rate */}
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-300">
                              {isEditingThisRow ? (
                                <input
                                  type="number"
                                  step="any"
                                  value={rowEdit22K}
                                  onChange={(e) => setRowEdit22K(e.target.value)}
                                  className="w-20 bg-slate-900 border border-amber-500 rounded px-2 py-1 text-xs text-amber-300 font-bold focus:outline-none"
                                />
                              ) : (
                                <span>{c.symbol} {typeof c.prices["22K"] === "number" ? c.prices["22K"].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : c.prices["22K"]}</span>
                              )}
                            </td>

                            {/* 21K Rate */}
                            <td className="px-4 py-3.5 font-mono text-xs font-medium text-slate-400">
                              {isEditingThisRow ? (
                                <input
                                  type="number"
                                  step="any"
                                  value={rowEdit21K}
                                  onChange={(e) => setRowEdit21K(e.target.value)}
                                  className="w-20 bg-slate-900 border border-amber-500 rounded px-2 py-1 text-xs text-amber-300 font-bold focus:outline-none"
                                />
                              ) : (
                                <span>{c.symbol} {typeof c.prices["21K"] === "number" ? c.prices["21K"].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : c.prices["21K"]}</span>
                              )}
                            </td>

                            {/* 18K Rate */}
                            <td className="px-4 py-3.5 font-mono text-xs font-medium text-slate-400">
                              {isEditingThisRow ? (
                                <input
                                  type="number"
                                  step="any"
                                  value={rowEdit18K}
                                  onChange={(e) => setRowEdit18K(e.target.value)}
                                  className="w-20 bg-slate-900 border border-amber-500 rounded px-2 py-1 text-xs text-amber-300 font-bold focus:outline-none"
                                />
                              ) : (
                                <span>{c.symbol} {typeof c.prices["18K"] === "number" ? c.prices["18K"].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : c.prices["18K"]}</span>
                              )}
                            </td>

                            {/* Sync Mode */}
                            <td className="px-4 py-3.5">
                              <button
                                onClick={() => {
                                  const newMode = mode === "manual" ? "auto" : "manual";
                                  setCountrySyncMode(c.code, newMode);
                                  refreshCountries();
                                  triggerToast(`${c.name} sync mode set to ${newMode.toUpperCase()}`);
                                }}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border cursor-pointer transition-all ${
                                  mode === "manual"
                                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
                                    : "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30"
                                }`}
                              >
                                {mode === "manual" ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                                <span>{mode}</span>
                              </button>
                            </td>

                            {/* Row Action Buttons */}
                            <td className="px-5 py-3.5 text-right">
                              {isEditingThisRow ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => handleSaveRowEdit(c.code)}
                                    className="p-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Save</span>
                                  </button>
                                  <button
                                    onClick={() => setEditingRowCode(null)}
                                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-end gap-2">
                                  <button 
                                    onClick={() => {
                                      setSelectedCountryCode(c.code);
                                      triggerToast(`Loaded ${c.name} into Manual Editor.`);
                                    }}
                                    className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                  >
                                    Editor
                                  </button>
                                  <button 
                                    onClick={() => handleStartRowEdit(c)}
                                    className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                    title="Inline Edit"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Target Country Manual Price Editor Card (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              
              <div className="bg-slate-950 rounded-2xl border border-amber-500/40 p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-amber-400" />
                    <span>Target Country Manual Editor</span>
                  </h3>
                  <span className="text-[10px] uppercase font-bold bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                    Live Push
                  </span>
                </div>

                {/* 1. Target Country Selector with Search */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black uppercase text-amber-400 tracking-wider">
                      1. Select Target Country
                    </label>
                    <span className="text-[10px] text-slate-400 font-bold">
                      {countries.length} Available
                    </span>
                  </div>

                  {/* Search Country Filter */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text"
                      placeholder="Search country name or code..."
                      value={countrySearchQuery}
                      onChange={(e) => setCountrySearchQuery(e.target.value)}
                      className="w-full pl-9 pr-8 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                    />
                    {countrySearchQuery && (
                      <button 
                        onClick={() => setCountrySearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Comprehensive Dropdown Selection containing ALL Monitored Countries */}
                  <select 
                    value={selectedCountryCode}
                    onChange={(e) => setSelectedCountryCode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-xl py-3 px-3.5 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    {filteredDropdownCountries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {getFlagEmoji(c.code)} {c.name} ({c.code}) — {c.symbol}{typeof c.prices["24K"] === "number" ? c.prices["24K"].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : c.prices["24K"]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Country Banner Summary */}
                {selectedCountry && (
                  <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{getFlagEmoji(selectedCountry.code)}</span>
                      <div>
                        <p className="text-xs font-black text-white">{selectedCountry.name}</p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          Currency: {selectedCountry.currency} ({selectedCountry.symbol})
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Current 24K</span>
                      <span className="text-xs font-mono font-bold text-amber-400">
                        {selectedCountry.symbol} {selectedCountry.prices["24K"].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                )}

                {/* 2. Sync Mode Toggle */}
                <div className="space-y-2 pt-1 border-t border-slate-800/80">
                  <label className="text-xs font-black uppercase text-amber-400 tracking-wider block">
                    2. Per-Country Sync Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSyncModeState("manual")}
                      className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        syncMode === "manual"
                          ? "bg-amber-500 text-slate-950 border-amber-400 shadow-md"
                          : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Manual Lock</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncModeState("auto")}
                      className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        syncMode === "auto"
                          ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-md"
                          : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Auto-Sync</span>
                    </button>
                  </div>
                </div>

                {/* 3. Price Input Fields for All Karats */}
                <div className="space-y-3 pt-1 border-t border-slate-800/80">
                  <label className="text-xs font-black uppercase text-amber-400 tracking-wider block">
                    3. Custom Karat Price Overrides ({selectedCountry?.symbol || "$"} / Gram)
                  </label>

                  {/* 24K Input */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-300 flex justify-between">
                      <span>24K Gold Rate (Gram)</span>
                      <span className="text-[10px] text-amber-400">Primary Benchmark</span>
                    </label>
                    <input 
                      type="number"
                      step="any"
                      placeholder="e.g. 20864.00"
                      value={customPrice24K}
                      onChange={(e) => handle24KChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl h-11 px-3.5 font-mono text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* USA Dynamic Spot Gold Sync Helper Card */}
                  {selectedCountryCode === "US" && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300 font-bold flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Spot Gold (1 Troy Oz):</span>
                        </span>
                        <span className="font-mono font-black text-amber-300 text-sm">
                          ${((parseFloat(String(customPrice24K)) || 0) * 31.1034768).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1 border-t border-amber-500/20 text-[11px] text-slate-400">
                        <span className="shrink-0">Quick set by Oz:</span>
                        <input
                          type="number"
                          step="any"
                          placeholder="e.g. 4327.50"
                          onChange={(e) => {
                            const ozVal = parseFloat(e.target.value);
                            if (!isNaN(ozVal) && ozVal > 0) {
                              handle24KChange((ozVal / 31.1034768).toFixed(2));
                            }
                          }}
                          className="w-24 bg-slate-900 border border-slate-700 focus:border-amber-500 rounded px-2 py-0.5 text-xs text-white font-mono"
                        />
                        <span>$/oz</span>
                      </div>
                      <p className="text-[10px] text-emerald-400 font-medium leading-tight">
                        ⚡ Saving this will immediately update the live Spot Price on both the Home page and the /us-gold-price page.
                      </p>
                    </div>
                  )}

                  {/* 22K Input */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400">22K Rate</label>
                      <input 
                        type="number"
                        step="any"
                        value={customPrice22K}
                        onChange={(e) => setCustomPrice22K(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg h-9 px-2 font-mono text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400">21K Rate</label>
                      <input 
                        type="number"
                        step="any"
                        value={customPrice21K}
                        onChange={(e) => setCustomPrice21K(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg h-9 px-2 font-mono text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400">18K Rate</label>
                      <input 
                        type="number"
                        step="any"
                        value={customPrice18K}
                        onChange={(e) => setCustomPrice18K(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg h-9 px-2 font-mono text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Save Override Action Button */}
                <button 
                  onClick={handleUpdatePrice}
                  className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-black rounded-xl uppercase tracking-wider text-xs shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Publish Price Override Live</span>
                </button>
              </div>

              {/* SEO Preview for Selected Country */}
              <div className="bg-slate-950 rounded-2xl border border-slate-800 p-5 space-y-3">
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-amber-400" />
                  <span>Live Search Preview ({selectedCountryCode})</span>
                </h4>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800/80 text-xs space-y-1">
                  <p className="font-bold text-blue-400 hover:underline">
                    Gold Price in {selectedCountry?.name || selectedCountryCode} Today (24K, 22K) - Live Rates
                  </p>
                  <p className="text-emerald-400 text-[10px] font-mono">
                    https://goldmonitor.org/{selectedCountry?.name.toLowerCase().replace(/\s+/g, "-")}-gold-price
                  </p>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Check real-time 24K, 22K, 21K, 18K gold rate per gram in {selectedCountry?.name || selectedCountryCode}. Updated live with institutional bullion benchmarks.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
