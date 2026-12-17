import React, { useState, useEffect } from "react";
import {
  Globe,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Server,
  Activity,
  History,
  Clock,
  Layers,
  ArrowUpRight,
  Database,
  Lock,
} from "lucide-react";
import {
  CountryGoldData,
  NormalizedGoldRate,
  CountryProviderStatus,
  GlobalSyncLog,
  GlobalPriceHistoryRecord,
} from "../services/providers/types";
import { adminFetch } from "../lib/adminAuth";

export const GlobalGoldAdmin: React.FC = () => {
  const [countriesData, setCountriesData] = useState<Record<string, CountryGoldData>>({});
  const [statuses, setStatuses] = useState<CountryProviderStatus[]>([]);
  const [logs, setLogs] = useState<GlobalSyncLog[]>([]);
  const [history, setHistory] = useState<GlobalPriceHistoryRecord[]>([]);
  const [selectedCountryFilter, setSelectedCountryFilter] = useState<string>("ALL");
  const [logLevelFilter, setLogLevelFilter] = useState<string>("ALL");
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [nextCheckIso, setNextCheckIso] = useState<string | null>(null);
  const [intervalMinutes, setIntervalMinutesState] = useState<number>(60);
  const [isAutoEnabled, setIsAutoEnabled] = useState<boolean>(true);

  const fetchState = async () => {
    try {
      const [latestRes, statusRes, logRes, historyRes, autoRes] = await Promise.all([
        fetch(`/api/gold/latest`),
        fetch(`/api/gold/statuses`),
        fetch(`/api/gold/logs?limit=50&country=${selectedCountryFilter}`),
        fetch(`/api/gold/history?country=${selectedCountryFilter}`),
        fetch(`/api/gold/auto-update`),
      ]);

      if (latestRes.ok) setCountriesData(await latestRes.json());
      if (statusRes.ok) setStatuses(await statusRes.json());
      if (logRes.ok) setLogs(await logRes.json());
      if (historyRes.ok) setHistory(await historyRes.json());
      if (autoRes.ok) {
        const autoData = await autoRes.json();
        setIsAutoEnabled(autoData.enabled);
        setIntervalMinutesState(autoData.intervalMinutes || 60);
        setNextCheckIso(autoData.nextCheckIso || null);
      }

      setLastSyncTime(new Date().toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    } catch (err) {
      console.error("Failed to fetch global provider state", err);
    }
  };

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 10000);
    return () => clearInterval(interval);
  }, [selectedCountryFilter]);

  const handleUpdateInterval = async (minutes: number) => {
    try {
      const res = await adminFetch(`/api/gold/auto-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: isAutoEnabled, intervalMinutes: minutes }),
      });
      if (res.ok) {
        const data = await res.json();
        setIntervalMinutesState(data.intervalMinutes);
        setNextCheckIso(data.nextCheckIso);
      }
    } catch (err) {
      console.error("Failed to update interval", err);
    }
  };

  const handleToggleAuto = async () => {
    const nextState = !isAutoEnabled;
    try {
      const res = await adminFetch(`/api/gold/auto-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextState, intervalMinutes }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsAutoEnabled(data.enabled);
      }
    } catch (err) {
      console.error("Failed to toggle auto update", err);
    }
  };

  const handleManualSync = async (countryCode?: string) => {
    setIsSyncing(true);
    try {
      await adminFetch(`/api/gold/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: countryCode === "ALL" ? undefined : countryCode }),
      });
      await fetchState();
    } catch (err) {
      console.error("Sync trigger error", err);
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredLogs = logs.filter((l) => logLevelFilter === "ALL" || l.level === logLevelFilter);
  const countriesList = Object.values(countriesData);

  return (
    <div className="bg-zinc-900 border border-amber-500/30 rounded-2xl p-6 shadow-2xl text-zinc-100 max-w-7xl mx-auto my-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/40 rounded-xl text-amber-400">
            <Globe className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-amber-300">GoldMonitor Production Collector Engine</h2>
              <button
                onClick={handleToggleAuto}
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                  isAutoEnabled
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30"
                    : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {isAutoEnabled ? "● AUTO RUNNING" : "○ PAUSED"}
              </button>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Enterprise Multi-Country Provider Architecture (BD, US, IN, PK, SA + Infinite Extensions)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Schedule Interval Selector */}
          <div className="flex items-center gap-2 bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800 text-xs">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-zinc-400 font-medium">শিডিউল ক্রোন:</span>
            <select
              value={intervalMinutes}
              onChange={(e) => handleUpdateInterval(Number(e.target.value))}
              className="bg-zinc-900 text-amber-300 font-bold px-2 py-1 rounded border border-zinc-700 outline-none text-xs cursor-pointer"
            >
              <option value={15}>১৫ মিনিট</option>
              <option value={30}>৩০ মিনিট</option>
              <option value={60}>১ ঘণ্টা (Cron: 0 * * * *)</option>
              <option value={120}>২ ঘণ্টা</option>
              <option value={360}>৬ ঘণ্টা</option>
              <option value={720}>১২ ঘণ্টা</option>
            </select>
          </div>

          <button
            onClick={() => handleManualSync("ALL")}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-zinc-950 font-bold rounded-xl text-sm transition-all shadow-lg shadow-amber-500/10 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "ম্যানুয়াল সিঙ্ক প্রসেসিং..." : "গ্লোবাল সিঙ্ক (Manual Trigger)"}
          </button>
        </div>
      </div>

      {/* Scheduler Status Banner */}
      <div className="mt-4 p-3 bg-zinc-950/80 rounded-xl border border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <div className="flex items-center gap-4">
          <span>
            <strong className="text-zinc-200">সর্বশেষ চেক:</strong> {lastSyncTime || "এখনই"}
          </span>
          {nextCheckIso && (
            <span>
              <strong className="text-amber-400">পরবর্তী শিডিউল চেক:</strong>{" "}
              {new Date(nextCheckIso).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
        </div>
        <div className="text-emerald-400 font-semibold flex items-center gap-1.5">
          <CheckCircle className="w-3.5 h-3.5" />
          ১০০% নরম্যালাইজড ডাটা সেফটি (জিরো ফলস ওভাররাইট)
        </div>
      </div>

      {/* Provider Status Grid */}
      <div className="mt-6">
        <h3 className="text-sm font-semibold text-zinc-300 mb-3 flex items-center gap-2">
          <Server className="w-4 h-4 text-amber-400" />
          অফিসিয়াল সোর্স প্রভাইডার স্ট্যাটাস ({statuses.length} টি দেশ সংযুক্ত)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {statuses.map((s) => {
            const countryData = countriesData[s.countryCode];
            return (
              <div
                key={s.countryCode}
                className="bg-zinc-950/70 border border-zinc-800/80 hover:border-amber-500/30 rounded-xl p-3.5 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {countryData?.flagUrl && (
                      <img src={countryData.flagUrl} alt={s.countryNameEn} className="w-5 h-3.5 rounded-xs object-cover" />
                    )}
                    <span className="font-bold text-sm text-zinc-200">{s.countryNameEn}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      s.sourceStatus === "ONLINE"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-red-500/20 text-red-400 border border-red-500/30"
                    }`}
                  >
                    {s.sourceStatus === "ONLINE" ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    {s.sourceStatus}
                  </span>
                </div>

                <div className="text-[11px] text-zinc-400 space-y-1">
                  <p className="truncate text-zinc-300 font-medium">{s.sourceName}</p>
                  {countryData?.rates?.["22k"] && (
                    <p className="text-amber-400 font-mono font-bold text-xs mt-1">
                      22K Gram: {countryData.currencySymbol} {countryData.rates["22k"]?.pricePerGram?.toLocaleString() ?? "0"}
                    </p>
                  )}
                  {countryData?.rates?.["22k"] && (
                    <p className="text-zinc-400 font-mono text-[11px]">
                      22K Vori: {countryData.currencySymbol} {countryData.rates["22k"]?.pricePerVori?.toLocaleString() ?? "0"}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleManualSync(s.countryCode)}
                  disabled={isSyncing}
                  className="w-full mt-3 py-1 bg-zinc-800 hover:bg-amber-500/20 hover:text-amber-300 border border-zinc-700/60 rounded-lg text-[11px] font-semibold text-zinc-300 transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Sync {s.countryCode}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 bg-zinc-950 p-2 rounded-xl border border-zinc-800">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-xs font-medium text-zinc-400 px-2">দেশ ফিল্টার:</span>
          <button
            onClick={() => setSelectedCountryFilter("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              selectedCountryFilter === "ALL"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            সব দেশ (All)
          </button>
          {statuses.map((s) => (
            <button
              key={s.countryCode}
              onClick={() => setSelectedCountryFilter(s.countryCode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedCountryFilter === s.countryCode
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {s.countryNameEn} ({s.countryCode})
            </button>
          ))}
        </div>
      </div>

      {/* Synchronized Live Rates Table */}
      <div className="mt-6">
        <h3 className="text-sm font-semibold text-zinc-300 mb-3 flex items-center gap-2">
          <Database className="w-4 h-4 text-amber-400" />
          নর্মালাইজড গ্লোবাল গোল্ড ডাটাবেস (গ্রাম, ভরি, আনা, রতি ও আউন্স হিসাব)
        </h3>

        <div className="overflow-x-auto border border-zinc-800 rounded-xl bg-zinc-950/60">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-zinc-900 text-zinc-400 uppercase font-mono text-[11px] border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4">দেশ / মুদ্রা</th>
                <th className="py-3 px-4">ক্যারেট</th>
                <th className="py-3 px-4">প্রতি গ্রাম</th>
                <th className="py-3 px-4">প্রতি ভরি (11.664g)</th>
                <th className="py-3 px-4">প্রতি আনা (1/16 Vori)</th>
                <th className="py-3 px-4">প্রতি রতি (1/6 Ana)</th>
                <th className="py-3 px-4">ভার্সন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-mono">
              {countriesList
                .filter((c: CountryGoldData) => selectedCountryFilter === "ALL" || c.countryCode === selectedCountryFilter)
                .flatMap((c: CountryGoldData) =>
                  (Object.values(c.rates) as NormalizedGoldRate[]).map((rate) => (
                    <tr key={`${c.countryCode}-${rate.karat}`} className="hover:bg-zinc-900/50 transition-colors">
                      <td className="py-2.5 px-4 font-sans font-medium text-zinc-200 flex items-center gap-2">
                        <img src={c.flagUrl} alt={c.countryNameEn} className="w-4 h-3 rounded-xs" />
                        {c.countryNameEn} ({c.currency})
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-amber-300">{rate.purityNameEn}</td>
                      <td className="py-2.5 px-4 font-bold text-zinc-100">
                        {c.currencySymbol} {rate?.pricePerGram?.toLocaleString() ?? "0"}
                      </td>
                      <td className="py-2.5 px-4 text-amber-400 font-bold">
                        {c.currencySymbol} {rate?.pricePerVori?.toLocaleString() ?? "0"}
                      </td>
                      <td className="py-2.5 px-4 text-zinc-300">
                        {c.currencySymbol} {rate?.pricePerAna?.toLocaleString() ?? "0"}
                      </td>
                      <td className="py-2.5 px-4 text-zinc-400">
                        {c.currencySymbol} {rate?.pricePerRoti?.toLocaleString() ?? "0"}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-sans text-emerald-400">v{c.version}</td>
                    </tr>
                  ))
                )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sync Audit Logs & History */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-400" />
              অটোমেশন সিঙ্ক লবস (Real-time Audit Trail)
            </h3>
            {/* Level Filter */}
            <div className="flex gap-1 text-[11px]">
              {["ALL", "SUCCESS", "ERROR", "INFO"].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLogLevelFilter(lvl)}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    logLevelFilter === lvl ? "bg-amber-500/20 text-amber-300 font-bold" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 h-64 overflow-y-auto font-mono text-xs space-y-2">
            {filteredLogs.length === 0 ? (
              <p className="text-zinc-500 text-center py-8">কোন সিঙ্ক লগ পাওয়া যায়নি...</p>
            ) : (
              filteredLogs.map((log) => (
                <div key={log.id} className="p-2 bg-zinc-900/60 rounded-lg border border-zinc-800/40 flex items-start gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      log.level === "SUCCESS"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : log.level === "ERROR"
                        ? "bg-red-500/20 text-red-400"
                        : "bg-blue-500/20 text-blue-400"
                    }`}
                  >
                    {log.level}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-zinc-200 text-xs font-sans leading-tight">{log.message}</p>
                    <span className="text-[10px] text-zinc-500">
                      {new Date(log.timestampIso).toLocaleTimeString()} • {log.countryCode}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-300 mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            মূল্য পরিবর্তন ইতিহাস (Price Change Detection Logs)
          </h3>
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 h-64 overflow-y-auto text-xs space-y-2">
            {history.length === 0 ? (
              <p className="text-zinc-500 text-center py-8">এখনো কোন দাম পরিবর্তন ডিটেক্ট হয়নি (স্থির)</p>
            ) : (
              history.map((h) => (
                <div key={h.id} className="p-2.5 bg-zinc-900/60 rounded-lg border border-zinc-800/40">
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-200">
                    <span>{h.countryCode} Gold Rate Updated</span>
                    <span className="text-amber-400 font-mono">Version {h.version}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    22K Gram change: {h.oldPricesPerGram["22k"]} → {h.newPricesPerGram["22k"]} (Diff: {h.differencesPerGram["22k"]})
                  </p>
                  <p className="text-[10px] text-zinc-500 mt-0.5">{new Date(h.timestampIso).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

