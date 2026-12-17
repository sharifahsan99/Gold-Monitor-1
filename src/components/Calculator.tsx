import React, { useState, useEffect } from "react";
import { getStoredBangladeshRates, subscribeToGoldPriceUpdates } from "../lib/goldPriceSync";
import { Sparkles, RotateCcw, Copy, Check, ChevronDown } from "lucide-react";

interface CalculatorProps {
  goldRates?: any;
  hideHeader?: boolean;
}

export default function Calculator({ hideHeader }: CalculatorProps) {
  // Mode: "calculate" (হিসাব) or "budget" (বাজেট)
  const [calcMode, setCalcMode] = useState<"calculate" | "budget">("calculate");
  
  // Price type: "auto" (অটো সোনার বাজার) or "custom" (কাস্টম রেট)
  const [priceType, setPriceType] = useState<"auto" | "custom">("auto");
  const [customPricePerGram, setCustomPricePerGram] = useState<string>("");

  // Metal category: "gold" (সোনা), "silver" (রুপা), "platinum" (প্লাটিনাম)
  const [metalCategory, setMetalCategory] = useState<"gold" | "silver" | "platinum">("gold");

  // Karat
  const [karat, setKarat] = useState<string>("22K");

  // Making charge per vhori (default 0 as requested)
  const [makingChargePerVhori, setMakingChargePerVhori] = useState<string>("0");

  // Unit: "vori" (ভরি) or "gram" (গ্রাম)
  const [unitMode, setUnitMode] = useState<"vori" | "gram">("vori");

  // Vori components
  const [inputVori, setInputVori] = useState<string>("1");
  const [inputAna, setInputAna] = useState<number>(0);
  const [inputRoti, setInputRoti] = useState<number>(0);
  const [inputPoint, setInputPoint] = useState<number>(0);

  // Gram component
  const [inputGram, setInputGram] = useState<string>("11.664");

  // Budget mode
  const [inputBudget, setInputBudget] = useState<string>("150000");

  // Result and copy states
  const [result, setResult] = useState<any | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [showFullBreakdown, setShowFullBreakdown] = useState<boolean>(true);

  // Live rates from store
  const [bdRates, setBdRates] = useState(() => getStoredBangladeshRates().rates);

  useEffect(() => {
    const unsubscribe = subscribeToGoldPriceUpdates((data) => {
      setBdRates(data.rates);
    });
    return unsubscribe;
  }, []);

  const defaultRates: Record<string, { pricePerGram: number; name: string }> = {
    "22K": { pricePerGram: bdRates["22k"]?.pricePerGram || 12200, name: "২২ ক্যারেট ক্যাডমিয়াম" },
    "21K": { pricePerGram: bdRates["21k"]?.pricePerGram || 11640, name: "২১ ক্যারেট" },
    "18K": { pricePerGram: bdRates["18k"]?.pricePerGram || 9980, name: "১৮ ক্যারেট" },
    "Sanatan": { pricePerGram: bdRates["sanatan"]?.pricePerGram || 8248, name: "সনাতন পদ্ধতি" },
    "24K": { pricePerGram: bdRates["24k"]?.pricePerGram || 13310, name: "২৪ ক্যারেট খাঁটি" },
    "Platinum": { pricePerGram: 14500, name: "প্লাটিনাম" },
    "Silver": { pricePerGram: bdRates["silver"]?.pricePerGram || 220, name: "রুপা (২২ ক্যারেট)" },
  };

  const convertToBanglaDigits = (numStr: string | number) => {
    const englishToBanglaDigits: Record<string, string> = {
      "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪",
      "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯"
    };
    return String(numStr).split("").map(char => englishToBanglaDigits[char] || char).join("");
  };

  const formatBanglaCurrency = (num: number) => {
    return "৳ " + convertToBanglaDigits(Math.round(num).toLocaleString("en-US"));
  };

  const computeCalculation = () => {
    let effectivePricePerGram = 0;

    if (priceType === "custom" && customPricePerGram && parseFloat(customPricePerGram) > 0) {
      effectivePricePerGram = parseFloat(customPricePerGram);
    } else {
      if (metalCategory === "silver") {
        effectivePricePerGram = defaultRates["Silver"].pricePerGram;
      } else if (metalCategory === "platinum") {
        effectivePricePerGram = defaultRates["Platinum"].pricePerGram;
      } else {
        effectivePricePerGram = defaultRates[karat]?.pricePerGram || defaultRates["22K"].pricePerGram;
      }
    }

    const makingCharge = parseFloat(makingChargePerVhori) || 0;
    const vatRatePerVhori = metalCategory === "silver" ? 100 : 2500;

    if (calcMode === "calculate") {
      let totalGrams = 0;
      let totalVhori = 0;

      if (unitMode === "vori") {
        const v = parseFloat(inputVori) || 0;
        const a = inputAna || 0;
        const r = inputRoti || 0;
        const p = inputPoint || 0;

        totalGrams = (v * 11.664) + (a * (11.664 / 16)) + (r * (11.664 / 96)) + (p * (11.664 / 960));
        totalVhori = totalGrams / 11.664;
      } else {
        totalGrams = parseFloat(inputGram) || 0;
        totalVhori = totalGrams / 11.664;
      }

      if (totalGrams <= 0) {
        setResult(null);
        return;
      }

      const goldValue = totalGrams * effectivePricePerGram;
      const totalMakingCharges = totalVhori * makingCharge;
      const totalVat = totalVhori * vatRatePerVhori;
      const grandTotal = goldValue + totalMakingCharges + totalVat;

      setResult({
        mode: "calculate",
        metalCategory,
        karat: metalCategory === "gold" ? karat : metalCategory === "silver" ? "Silver" : "Platinum",
        totalGrams,
        totalVhori,
        goldValue,
        totalMakingCharges,
        totalVat,
        vatRatePerVhori,
        grandTotal,
        pricePerGram: effectivePricePerGram,
      });
    } else {
      // Budget mode
      const budget = parseFloat(inputBudget) || 0;
      if (budget <= 0) {
        setResult(null);
        return;
      }

      const costPerVhori = (effectivePricePerGram * 11.664) + makingCharge + vatRatePerVhori;
      const calculatedVhori = budget / costPerVhori;
      const calculatedGrams = calculatedVhori * 11.664;

      const v = Math.floor(calculatedVhori);
      const remainingAfterV = (calculatedVhori - v) * 16;
      const a = Math.floor(remainingAfterV);
      const remainingAfterA = (remainingAfterV - a) * 6;
      const r = Math.floor(remainingAfterA);
      const remainingAfterR = (remainingAfterA - r) * 10;
      const p = Math.round(remainingAfterR);

      const goldValue = calculatedGrams * effectivePricePerGram;
      const totalMakingCharges = calculatedVhori * makingCharge;
      const totalVat = calculatedVhori * vatRatePerVhori;

      setResult({
        mode: "budget",
        budget,
        metalCategory,
        karat: metalCategory === "gold" ? karat : metalCategory === "silver" ? "Silver" : "Platinum",
        calculatedVhori,
        calculatedGrams,
        breakdown: { vori: v, ana: a, roti: r, point: p },
        goldValue,
        totalMakingCharges,
        totalVat,
        vatRatePerVhori,
        grandTotal: budget,
        pricePerGram: effectivePricePerGram,
      });
    }
  };

  useEffect(() => {
    computeCalculation();
  }, [
    calcMode,
    priceType,
    customPricePerGram,
    metalCategory,
    karat,
    makingChargePerVhori,
    unitMode,
    inputVori,
    inputAna,
    inputRoti,
    inputPoint,
    inputGram,
    inputBudget,
    bdRates,
  ]);

  const handleReset = () => {
    setCalcMode("calculate");
    setPriceType("auto");
    setCustomPricePerGram("");
    setMetalCategory("gold");
    setKarat("22K");
    setMakingChargePerVhori("0");
    setUnitMode("vori");
    setInputVori("1");
    setInputAna(0);
    setInputRoti(0);
    setInputPoint(0);
    setInputGram("11.664");
    setInputBudget("150000");
  };

  const handleCopyResult = () => {
    if (!result) return;
    let text = "";
    if (result.mode === "calculate") {
      text = `GoldMonitor | স্বর্ণের হিসাব:\n• ধরন: ${defaultRates[result.karat]?.name || result.karat}\n• ওজন: ${convertToBanglaDigits(result.totalVhori.toFixed(4))} ভরি (${convertToBanglaDigits(result.totalGrams.toFixed(3))} গ্রাম)\n• স্বর্ণের মূল্য: ${formatBanglaCurrency(result.goldValue)}\n• মজুরি: ${formatBanglaCurrency(result.totalMakingCharges)}\n• VAT: ${formatBanglaCurrency(result.totalVat)}\n• সর্বমোট: ${formatBanglaCurrency(result.grandTotal)}`;
    } else {
      text = `GoldMonitor | বাজেট হিসাব:\n• বাজেট: ${formatBanglaCurrency(result.budget)}\n• প্রাপ্ত সোনা: ${convertToBanglaDigits(result.breakdown.vori)} ভরি ${convertToBanglaDigits(result.breakdown.ana)} আনা ${convertToBanglaDigits(result.breakdown.roti)} রতি ${convertToBanglaDigits(result.breakdown.point)} পয়েন্ট (${convertToBanglaDigits(result.calculatedGrams.toFixed(3))} গ্রাম)`;
    }
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-[440px] sm:max-w-[460px] mx-auto px-1.5 sm:px-0">
      <div className="bg-white dark:bg-zinc-900 border border-slate-300/90 dark:border-zinc-700/80 rounded-2xl shadow-xl overflow-hidden transition-all text-slate-800 dark:text-zinc-100">
        
        {/* Header Mode Selector Row */}
        <div className="bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2.5 border-b border-slate-200 dark:border-zinc-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              ক্যালকুলেটর মুড:
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="calcMode"
                checked={calcMode === "calculate"}
                onChange={() => setCalcMode("calculate")}
                className="w-4 h-4 text-blue-700 focus:ring-blue-600 dark:bg-zinc-800 cursor-pointer"
              />
              <span className={calcMode === "calculate" ? "text-blue-700 dark:text-blue-400 font-black" : "text-slate-600 dark:text-zinc-400"}>
                হিসাব
              </span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="calcMode"
                checked={calcMode === "budget"}
                onChange={() => setCalcMode("budget")}
                className="w-4 h-4 text-blue-700 focus:ring-blue-600 dark:bg-zinc-800 cursor-pointer"
              />
              <span className={calcMode === "budget" ? "text-blue-700 dark:text-blue-400 font-black" : "text-slate-600 dark:text-zinc-400"}>
                বাজেট
              </span>
            </label>
          </div>
        </div>

        {/* 2-Column Grid Fields Container */}
        <div className="divide-y divide-slate-200 dark:divide-zinc-700/80">
          
          {/* Row 1: মূল্যের ধরন | Auto price by */}
          <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-zinc-700/80 p-2.5 sm:p-3 bg-white dark:bg-zinc-900 gap-2">
            <div className="flex flex-col gap-1 pr-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                মূল্যের ধরন
              </label>
              <select
                value={priceType}
                onChange={(e) => setPriceType(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
              >
                <option value="auto">অটো সোনার বাজার</option>
                <option value="custom">কাস্টম রেট লিখুন</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 pl-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                Auto price by:
              </label>
              <select
                value={metalCategory}
                onChange={(e) => setMetalCategory(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
              >
                <option value="gold">সোনা</option>
                <option value="silver">রুপা</option>
                <option value="platinum">প্লাটিনাম</option>
              </select>
            </div>
          </div>

          {/* Custom Price Input if selected */}
          {priceType === "custom" && (
            <div className="p-2.5 bg-amber-50/50 dark:bg-amber-950/20 border-b border-slate-200 dark:border-zinc-700">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-amber-900 dark:text-amber-200 whitespace-nowrap">
                  প্রতি গ্রাম রেট (৳):
                </label>
                <input
                  type="number"
                  placeholder="যেমন: ১২২০০"
                  value={customPricePerGram}
                  onChange={(e) => setCustomPricePerGram(e.target.value)}
                  className="w-32 bg-white dark:bg-zinc-800 text-slate-900 dark:text-white border border-amber-300 dark:border-amber-700 rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>
          )}

          {/* Row 2: ক্যারেট সিলেক্ট করুন | ভরিতে মজুরি */}
          <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-zinc-700/80 p-2.5 sm:p-3 bg-white dark:bg-zinc-900 gap-2">
            <div className="flex flex-col gap-1 pr-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                ক্যারেট সিলেক্ট করুন:
              </label>
              {metalCategory === "gold" ? (
                <select
                  value={karat}
                  onChange={(e) => setKarat(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value="22K">২২ ক্যারেট ক্যাডমিয়াম</option>
                  <option value="21K">২১ ক্যারেট</option>
                  <option value="18K">১৮ ক্যারেট</option>
                  <option value="Sanatan">সনাতন পদ্ধতি</option>
                  <option value="24K">২৪ ক্যারেট খাঁটি</option>
                </select>
              ) : (
                <div className="bg-slate-100 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-600 dark:text-zinc-300">
                  {metalCategory === "silver" ? "২২ ক্যারেট রুপা" : "খাঁটি প্লাটিনাম"}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1 pl-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                ভরিতে মজুরি:
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={makingChargePerVhori === "0" ? "" : makingChargePerVhori}
                  onChange={(e) => setMakingChargePerVhori(e.target.value === "" ? "0" : e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg pl-2 pr-6 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none placeholder:text-slate-400"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                  ৳
                </span>
              </div>
            </div>
          </div>

          {/* Row 3: ওজন একক Selection (In calculate mode) or বাজেট Input */}
          {calcMode === "calculate" ? (
            <>
              {/* Unit Radio Toggle */}
              <div className="px-3.5 py-2 bg-slate-50/70 dark:bg-zinc-800/50 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-zinc-300 text-[11px]">
                  ওজন একক:
                </span>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="unitMode"
                      checked={unitMode === "vori"}
                      onChange={() => setUnitMode("vori")}
                      className="w-3.5 h-3.5 text-blue-700 focus:ring-blue-600 cursor-pointer"
                    />
                    <span className={unitMode === "vori" ? "font-black text-blue-700 dark:text-blue-400" : "text-slate-600 dark:text-zinc-400"}>
                      Vori (ভরি)
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="unitMode"
                      checked={unitMode === "gram"}
                      onChange={() => setUnitMode("gram")}
                      className="w-3.5 h-3.5 text-blue-700 focus:ring-blue-600 cursor-pointer"
                    />
                    <span className={unitMode === "gram" ? "font-black text-blue-700 dark:text-blue-400" : "text-slate-600 dark:text-zinc-400"}>
                      Gram (গ্রাম)
                    </span>
                  </label>
                </div>
              </div>

              {/* Weight Inputs (Vori vs Gram) */}
              {unitMode === "vori" ? (
                <>
                  {/* ভরি লিখুন | আনা সিলেক্ট করুন */}
                  <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-zinc-700/80 p-2.5 sm:p-3 bg-white dark:bg-zinc-900 gap-2">
                    <div className="flex flex-col gap-1 pr-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                        ভরি লিখুন:
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={inputVori}
                        onChange={(e) => setInputVori(e.target.value)}
                        placeholder="0"
                        className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1 pl-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                        আনা সিলেক্ট করুন:
                      </label>
                      <select
                        value={inputAna}
                        onChange={(e) => setInputAna(parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
                      >
                        <option value={0}>০ আনা</option>
                        {Array.from({ length: 15 }, (_, i) => i + 1).map((a) => (
                          <option key={a} value={a}>
                            {convertToBanglaDigits(a)} আনা
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* রতি সিলেক্ট করুন | পয়েন্ট সিলেক্ট করুন */}
                  <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-zinc-700/80 p-2.5 sm:p-3 bg-white dark:bg-zinc-900 gap-2">
                    <div className="flex flex-col gap-1 pr-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                        রতি সিলেক্ট করুন:
                      </label>
                      <select
                        value={inputRoti}
                        onChange={(e) => setInputRoti(parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
                      >
                        <option value={0}>০ রতি</option>
                        {Array.from({ length: 5 }, (_, i) => i + 1).map((r) => (
                          <option key={r} value={r}>
                            {convertToBanglaDigits(r)} রতি
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1 pl-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                        পয়েন্ট সিলেক্ট করুন:
                      </label>
                      <select
                        value={inputPoint}
                        onChange={(e) => setInputPoint(parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
                      >
                        <option value={0}>০ পয়েন্ট</option>
                        {Array.from({ length: 9 }, (_, i) => i + 1).map((p) => (
                          <option key={p} value={p}>
                            {convertToBanglaDigits(p)} পয়েন্ট
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-3 bg-white dark:bg-zinc-900">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                    গ্রাম লিখুন (Gram):
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={inputGram}
                      onChange={(e) => setInputGram(e.target.value)}
                      placeholder="যেমন: ১১.৬৬৪"
                      className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg pl-3 pr-12 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      গ্রাম
                    </span>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Budget Mode Input */
            <div className="p-3 bg-white dark:bg-zinc-900">
              <label className="text-[11px] font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                আপনার বাজেট লিখুন (টাকা):
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  ৳
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={inputBudget}
                  onChange={(e) => setInputBudget(e.target.value)}
                  placeholder="যেমন: ১,৫০,০০০"
                  className="w-full bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white border border-slate-300 dark:border-zinc-700 rounded-lg pl-7 pr-3 py-2 text-sm font-bold focus:ring-1 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Row: VAT & Policy Info (Compact Strip) */}
          <div className="px-3.5 py-2 bg-amber-50/60 dark:bg-amber-950/20 flex items-center justify-between text-xs border-t border-slate-200 dark:border-zinc-700/80">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-800 dark:text-zinc-200 text-[11px]">
                VAT:
              </span>
              <span className="font-extrabold text-amber-900 dark:text-amber-300 text-xs bg-amber-200/60 dark:bg-amber-900/60 px-1.5 py-0.5 rounded">
                {metalCategory === "silver" ? "৳ ১০০ / ভরি" : "৳ ২,৫০০ / ভরি"}
              </span>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-300/30">
              বাজুস নির্ধারিত
            </span>
          </div>

        </div>

        {/* Action Button: হিসেব করে দেখুন */}
        <div className="p-3 bg-slate-50 dark:bg-zinc-800/80 border-t border-slate-200 dark:border-zinc-700">
          <button
            type="button"
            onClick={() => {
              computeCalculation();
              setShowFullBreakdown(true);
            }}
            className="w-full bg-[#104DA1] hover:bg-[#0c3c80] active:scale-[0.99] text-white text-sm font-black py-2.5 px-4 rounded-xl transition-all shadow-md shadow-blue-900/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>হিসেব করে দেখুন</span>
          </button>
        </div>

        {/* Calculated Result Output Box (Instant & Sleek) */}
        {result && showFullBreakdown && (
          <div className="border-t border-slate-200 dark:border-zinc-700 bg-gradient-to-b from-[#FAF5E8] to-[#F5EAD4] dark:from-zinc-900 dark:to-zinc-850 p-3.5 sm:p-4 transition-all">
            
            <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-amber-900/10 dark:border-amber-400/10">
              <span className="text-[11px] font-black text-amber-900 dark:text-amber-300 uppercase tracking-wider">
                {result.mode === "calculate" ? "মূল্য বিবরণী" : "বাজেট অনুযায়ী প্রাপ্ত সোনা"}
              </span>
              
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 dark:text-amber-200 bg-white/80 dark:bg-zinc-800/80 hover:bg-white px-2 py-0.5 rounded border border-amber-400/20 cursor-pointer"
                >
                  {copied ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
                  <span>{copied ? "কপি হয়েছে" : "কপি"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1 rounded text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                  title="রিসেট"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {result.mode === "calculate" ? (
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 text-[11px]">
                  <span>মোট ওজন:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {convertToBanglaDigits(result.totalVhori.toFixed(4))} ভরি ({convertToBanglaDigits(result.totalGrams.toFixed(3))} গ্রাম)
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 text-[11px]">
                  <span>ধাতুর মূল্য ({defaultRates[result.karat]?.name || result.karat}):</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatBanglaCurrency(result.goldValue)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 text-[11px]">
                  <span>মজুরি চার্জ:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatBanglaCurrency(result.totalMakingCharges)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 text-[11px] pb-1.5 border-b border-amber-900/10 dark:border-amber-400/10">
                  <span>VAT:</span>
                  <span className="font-bold text-amber-900 dark:text-amber-400">
                    {formatBanglaCurrency(result.totalVat)}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    সর্বমোট প্রদেয় মূল্য:
                  </span>
                  <span className="text-lg sm:text-xl font-black text-amber-700 dark:text-amber-400 font-display">
                    {formatBanglaCurrency(result.grandTotal)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 text-[11px]">
                  <span>আপনার বাজেট:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatBanglaCurrency(result.budget)}
                  </span>
                </div>

                <div className="p-2.5 bg-amber-500/15 dark:bg-amber-900/30 rounded-xl border border-amber-500/25 text-center">
                  <span className="text-[10px] text-amber-900 dark:text-amber-300 font-bold block mb-0.5">
                    মোট প্রাপ্ত সোনা (বিশুদ্ধ + মজুরি + ভ্যাট সহ):
                  </span>
                  <div className="text-base sm:text-lg font-black text-amber-900 dark:text-amber-300 font-display">
                    {convertToBanglaDigits(result.breakdown.vori)} ভরি {convertToBanglaDigits(result.breakdown.ana)} আনা {convertToBanglaDigits(result.breakdown.roti)} রতি {convertToBanglaDigits(result.breakdown.point)} পয়েন্ট
                  </div>
                  <span className="text-[10px] font-mono text-slate-600 dark:text-zinc-400">
                    মোট গ্রাম: {convertToBanglaDigits(result.calculatedGrams.toFixed(3))} গ্রাম
                  </span>
                </div>
              </div>
            )}

            <div className="mt-2.5 pt-1.5 border-t border-amber-900/10 dark:border-amber-400/10 text-[9px] text-slate-500 dark:text-zinc-400 text-center font-medium">
              * বাজুস নির্ধারিত লাইভ মূল্য ও ফিক্সড ভ্যাট অনুযায়ী নিখুঁত হিসাব
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
