import React, { useState, useEffect } from "react";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Database,
  Layers,
  Activity,
  Server,
  ChevronRight,
  Calculator,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import {
  BajusDatabaseRecord,
  PriceHistoryRecord,
  SyncLogEntry,
  BajusSchedulerStatus,
  GoldKaratKey,
} from "../services/bajus/types";
import { BajusConverter } from "../services/bajus/converter";
import { adminFetch } from "../lib/adminAuth";

export const BajusAutomationAdmin: React.FC = () => {
  const [latestData, setLatestData] = useState<BajusDatabaseRecord | null>(null);
  const [history, setHistory] = useState<PriceHistoryRecord[]>([]);
  const [logs, setLogs] = useState<SyncLogEntry[]>([]);
  const [status, setStatus] = useState<BajusSchedulerStatus | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "units" | "history" | "logs" | "calculator">("overview");

  // Calculator test state
  const [calcKarat, setCalcKarat] = useState<GoldKaratKey>("22k");
  const [calcVori, setCalcVori] = useState<number>(1);
  const [calcAna, setCalcAna] = useState<number>(0);
  const [calcRoti, setCalcRoti] = useState<number>(0);
  const [calcGram, setCalcGram] = useState<number>(0);

  const fetchSystemState = async () => {
    try {
      const [resLatest, resHistory, resLogs, resStatus] = await Promise.all([
        fetch("/api/bajus/latest").then((r) => r.json()),
        fetch("/api/bajus/history").then((r) => r.json()),
        fetch("/api/bajus/logs?limit=30").then((r) => r.json()),
        fetch("/api/bajus/status").then((r) => r.json()),
      ]);

      setLatestData(resLatest);
      setHistory(resHistory);
      setLogs(resLogs);
      setStatus(resStatus);
    } catch (e) {
      console.warn("Error fetching BAJUS backend state:", e);
    }
  };

  useEffect(() => {
    fetchSystemState();
    const interval = setInterval(fetchSystemState, 10000); // Poll status every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await adminFetch("/api/bajus/sync", { method: "POST" });
      const data = await res.json();
      setSyncFeedback(data.message || "Sync completed successfully");
      await fetchSystemState();
    } catch (err: any) {
      setSyncFeedback(`Sync failed: ${err?.message || "Server error"}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const selectedGramPrice = latestData?.rates[calcKarat]?.pricePerGram || 0;
  const calculatedTotalBdt = BajusConverter.calculateCustomWeightValue(selectedGramPrice, {
    vori: calcVori,
    ana: calcAna,
    roti: calcRoti,
    gram: calcGram,
  });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 my-8">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-amber-500/30 dark:border-zinc-800 p-6 sm:p-8 shadow-xl">
        
        {/* Header Title Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-extrabold text-xs px-3 py-1 rounded-full border border-amber-500/20">
                <Server className="w-3.5 h-3.5" /> BAJUS AUTOMATION ENGINE
              </span>
              <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold text-xs px-2.5 py-1 rounded-full border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> VERSION {latestData?.version || 1}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
              বাংলাদেশ জুয়েলার্স সমিতি (BAJUS) লাইভ অটোমেশন প্যানেল
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              অফিসিয়াল BAJUS ওয়েবসাইট (<a href="https://www.bajus.org/gold-price" target="_blank" rel="noreferrer" className="text-amber-600 dark:text-amber-400 underline font-semibold">www.bajus.org/gold-price</a>) হতে স্বয়ংক্রিয় মূল্য সংগ্রাহক ও ইউনিট কনভার্সন সিস্টেম।
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-extrabold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
              <span>{isSyncing ? "BAJUS সিঙ্ক হচ্ছে..." : "এখনই BAJUS সিঙ্ক করুন (Sync Now)"}</span>
            </button>
          </div>
        </div>

        {syncFeedback && (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-between">
            <span>{syncFeedback}</span>
            <button onClick={() => setSyncFeedback(null)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">✕</button>
          </div>
        )}

        {/* Dashboard Status Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">
          <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
            <span className="text-[11px] font-bold text-zinc-400 block mb-1">অফিসিয়াল সোর্স স্ট্যাটাস</span>
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${status?.sourceStatus === "ONLINE" ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`}></span>
              <span className="font-extrabold text-sm text-zinc-900 dark:text-white">
                {status?.sourceStatus === "ONLINE" ? "BAJUS (200 OK - Active)" : "Degraded / Offline"}
              </span>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
            <span className="text-[11px] font-bold text-zinc-400 block mb-1">সর্বশেষ সিঙ্ক সময়</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-zinc-800 dark:text-zinc-200">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{status?.lastCheckIso ? new Date(status.lastCheckIso).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }) : "প্রসেসিং..."}</span>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
            <span className="text-[11px] font-bold text-zinc-400 block mb-1">পরবর্তী সিঙ্ক টাইমার</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
              <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{status?.nextScheduledCheckIso ? new Date(status.nextScheduledCheckIso).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit", hour12: true }) : "১৫ মি. অন্তরালে"}</span>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
            <span className="text-[11px] font-bold text-zinc-400 block mb-1">ডাটাবেজ ভার্সন</span>
            <div className="flex items-center gap-1.5 font-mono font-black text-sm text-amber-600 dark:text-amber-400">
              <Database className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Build v{latestData?.version || 1}</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap border-b border-zinc-200 dark:border-zinc-800 gap-2 mb-6">
          <button
            onClick={() => setActiveTab("overview")}
            className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer ${
              activeTab === "overview"
                ? "border-amber-500 text-amber-600 dark:text-amber-400"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            সব ক্যাটাগরির লাইভ রেট
          </button>
          <button
            onClick={() => setActiveTab("units")}
            className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer ${
              activeTab === "units"
                ? "border-amber-500 text-amber-600 dark:text-amber-400"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            ইউনিট ক্যালকুলেশন ম্যাট্রিক্স (ভরি, আনা, রতি, গ্রাম)
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer ${
              activeTab === "history"
                ? "border-amber-500 text-amber-600 dark:text-amber-400"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            মূল্য পরিবর্তনের ইতিহাস ({history.length})
          </button>
          <button
            onClick={() => setActiveTab("calculator")}
            className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer ${
              activeTab === "calculator"
                ? "border-amber-500 text-amber-600 dark:text-amber-400"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            ওজন ও মূল্য ক্যালকুলেটর
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`pb-3 px-4 text-xs font-black transition-colors border-b-2 cursor-pointer ${
              activeTab === "logs"
                ? "border-amber-500 text-amber-600 dark:text-amber-400"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            অটোমেশন সিস্টেম লগ ({logs.length})
          </button>
        </div>

        {/* TAB 1: OVERVIEW RATES */}
        {activeTab === "overview" && latestData && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(latestData.rates) as GoldKaratKey[]).filter((k) => k !== "24k").map((key) => {
              const item = latestData.rates[key];
              return (
                <div
                  key={key}
                  className="bg-zinc-50 dark:bg-zinc-800/40 p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 hover:border-amber-500/40 transition-all"
                >
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-zinc-200 dark:border-zinc-700/60">
                    <div>
                      <h4 className="font-extrabold text-base text-zinc-900 dark:text-white">{item.purityNameBn}</h4>
                      <span className="text-[10px] text-zinc-400 font-mono">{item.purityNameEn}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-0.5 text-xs font-black px-2.5 py-1 rounded-lg ${
                        item.isUp
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {item.isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                      <span>৳ {item.changeAmountBdt.toLocaleString("bn-BD")}</span>
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-500 dark:text-zinc-400">প্রতি ভরি (১ vori):</span>
                      <span className="font-mono font-black text-amber-600 dark:text-amber-400 text-sm">
                        ৳ {item.pricePerVori.toLocaleString("bn-BD")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-500 dark:text-zinc-400">প্রতি গ্রাম (১ gram):</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                        ৳ {item.pricePerGram.toLocaleString("bn-BD")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-500 dark:text-zinc-400">প্রতি আনা (১ ana):</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                        ৳ {item.pricePerAna.toLocaleString("bn-BD")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-500 dark:text-zinc-400">প্রতি রতি (১ roti):</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                        ৳ {item.pricePerRoti.toLocaleString("bn-BD")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: UNIT CALCULATIONS MATRIX */}
        {activeTab === "units" && latestData && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3.5 rounded-l-xl">স্বর্ণের ক্যাটাগরি</th>
                  <th className="p-3.5">প্রতি গ্রাম (Gram)</th>
                  <th className="p-3.5">প্রতি ভরি (11.664g)</th>
                  <th className="p-3.5">প্রতি আনা (0.729g)</th>
                  <th className="p-3.5 rounded-r-xl">প্রতি রতি (0.1215g)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono">
                {(Object.keys(latestData.rates) as GoldKaratKey[]).filter((k) => k !== "24k").map((key) => {
                  const item = latestData.rates[key];
                  return (
                    <tr key={key} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                      <td className="p-3.5 font-sans font-extrabold text-zinc-900 dark:text-white">
                        {item.purityNameBn} ({key.toUpperCase()})
                      </td>
                      <td className="p-3.5 font-bold">৳ {item.pricePerGram.toLocaleString("bn-BD")}</td>
                      <td className="p-3.5 font-black text-amber-600 dark:text-amber-400">৳ {item.pricePerVori.toLocaleString("bn-BD")}</td>
                      <td className="p-3.5">৳ {item.pricePerAna.toLocaleString("bn-BD")}</td>
                      <td className="p-3.5">৳ {item.pricePerRoti.toLocaleString("bn-BD")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: PRICE CHANGE HISTORY */}
        {activeTab === "history" && (
          <div className="space-y-3">
            {history.map((record) => (
              <div
                key={record.id}
                className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/80 dark:border-zinc-800 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-zinc-200 dark:border-zinc-700/60 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-zinc-900 dark:text-white">{record.slotName}</span>
                    <span className="text-zinc-400 font-mono text-[11px]">{record.dateBn}</span>
                  </div>
                  <span className="text-zinc-400 font-mono text-[10px]">
                    {new Date(record.timestampIso).toLocaleString("bn-BD")}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {(Object.keys(record.newPrices) as GoldKaratKey[]).filter((k) => k !== "24k").map((key) => {
                    const diff = record.differences[key];
                    const isUp = diff >= 0;
                    return (
                      <div key={key} className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
                        <span className="font-bold text-[10px] text-zinc-400 block uppercase">{key} (ভরি)</span>
                        <div className="font-mono font-extrabold text-zinc-900 dark:text-white my-0.5">
                          ৳ {record.newPrices[key]?.toLocaleString("bn-BD")}
                        </div>
                        <div className={`text-[10px] font-bold ${isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                          {isUp ? "+" : ""}{diff?.toLocaleString("bn-BD")} ৳ ({record.percentageChanges[key]}%)
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: CALCULATOR */}
        {activeTab === "calculator" && latestData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-zinc-50 dark:bg-zinc-800/30 p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="space-y-4">
              <h4 className="font-extrabold text-base text-zinc-900 dark:text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-amber-500" /> কাস্টম ওজন কনভার্টার টেস্ট
              </h4>

              <div>
                <label className="text-xs font-bold text-zinc-500 block mb-1">স্বর্ণের ধরণ নির্বাচন করুন:</label>
                <select
                  value={calcKarat}
                  onChange={(e) => setCalcKarat(e.target.value as GoldKaratKey)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
                >
                  {(Object.keys(latestData.rates) as GoldKaratKey[]).map((k) => (
                    <option key={k} value={k}>
                      {latestData.rates[k].purityNameBn} (৳ {latestData.rates[k].pricePerGram}/গ্রাম)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">ভরি (Vori)</label>
                  <input
                    type="number"
                    min="0"
                    value={calcVori}
                    onChange={(e) => setCalcVori(Number(e.target.value))}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-center"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">আনা (Ana)</label>
                  <input
                    type="number"
                    min="0"
                    value={calcAna}
                    onChange={(e) => setCalcAna(Number(e.target.value))}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-center"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">রতি (Roti)</label>
                  <input
                    type="number"
                    min="0"
                    value={calcRoti}
                    onChange={(e) => setCalcRoti(Number(e.target.value))}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-center"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">গ্রাম (Gram)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={calcGram}
                    onChange={(e) => setCalcGram(Number(e.target.value))}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-center"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-white rounded-2xl p-6 flex flex-col justify-between shadow-lg">
              <div>
                <span className="text-xs font-extrabold text-amber-100 uppercase tracking-wider block mb-1">
                  মোট হিসাবকৃত বাজুস বাজার দর
                </span>
                <div className="font-mono font-black text-3xl sm:text-4xl my-2">
                  ৳ {calculatedTotalBdt.toLocaleString("bn-BD")}
                </div>
                <p className="text-xs text-amber-100/90 leading-relaxed mt-2">
                  অফিসিয়াল ১ ভরি = ১১.৬৬৪ গ্রাম, ১ আনা = ১/১৬ ভরি, ১ রতি = ১/৬ আনা গাণিতিক সূত্র দ্বারা সঠিকভাবে হিসাবকৃত।
                </p>
              </div>

              <div className="pt-4 border-t border-amber-400/40 text-[11px] font-semibold text-amber-100 flex justify-between">
                <span>নির্বাচন: {latestData.rates[calcKarat]?.purityNameBn}</span>
                <span>স্বয়ংক্রিয় গণনা সক্রিয়</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SYSTEM LOGS */}
        {activeTab === "logs" && (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/60 dark:border-zinc-800 text-xs font-mono flex items-start gap-3"
              >
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${
                    log.level === "SUCCESS"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : log.level === "ERROR"
                      ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      : log.level === "WARN"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : "bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  {log.level}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-zinc-800 dark:text-zinc-200 font-sans font-semibold">{log.message}</p>
                  {log.details && (
                    <pre className="text-[10px] text-zinc-400 mt-1 overflow-x-auto bg-zinc-100 dark:bg-zinc-900 p-2 rounded-lg">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                  )}
                </div>
                <span className="text-[10px] text-zinc-400 shrink-0">
                  {new Date(log.timestampIso).toLocaleTimeString("bn-BD")}
                </span>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
};
