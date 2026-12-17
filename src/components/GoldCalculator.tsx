import React, { useState, useEffect, useMemo } from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import Breadcrumb from "./Breadcrumb";
import { initialCountries } from "../data";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { 
  getStoredBangladeshRates, 
  subscribeToGoldPriceUpdates,
  getStoredIndiaRates,
  subscribeToIndiaGoldPriceUpdates,
  getStoredGlobalCountryRates,
  subscribeToGlobalCountryRates
} from "../lib/goldPriceSync";
import { 
  Calculator, 
  Scale, 
  ArrowRightLeft, 
  Copy, 
  Check, 
  Printer, 
  Download,
  Loader2,
  TrendingUp, 
  ShieldCheck, 
  Sparkles,
  ChevronDown
} from "lucide-react";
import {
  downloadValuationSlip,
  SlipExportFormat,
  ValuationSlipData,
} from "../lib/slipExporter";

interface GoldCalculatorProps {
  onNavigateToScreen: (screenId: string) => void;
}

type PurityType = "24K" | "22K" | "21K" | "18K" | "Silver";
type WeightUnitType = "Gram" | "Vori" | "Tola" | "Ounce" | "Troy Ounce" | "Kilogram";

const UNIT_CONVERSIONS_TO_GRAM: Record<WeightUnitType, number> = {
  "Gram": 1.0,
  "Vori": 11.6638,
  "Tola": 11.6638,
  "Ounce": 28.3495,
  "Troy Ounce": 31.1035,
  "Kilogram": 1000.0,
};

export default function GoldCalculator({ onNavigateToScreen }: GoldCalculatorProps) {
  const [selectedCountryCode, setSelectedCountryCode] = useState("BD");
  const [purity, setPurity] = useState<PurityType>("22K");
  const [weightUnit, setWeightUnit] = useState<WeightUnitType>("Vori");
  const [weightAmount, setWeightAmount] = useState<number>(1);
  const [makingChargePct, setMakingChargePct] = useState<number>(3.5);
  const [taxPercent, setTaxPercent] = useState<number>(5.0);
  const [copied, setCopied] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<SlipExportFormat | null>(null);
  const [exportedFormat, setExportedFormat] = useState<SlipExportFormat | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Converters state
  const [convWeightVal, setConvWeightVal] = useState<number>(1);
  const [convWeightFrom, setConvWeightFrom] = useState<WeightUnitType>("Vori");
  const [convWeightTo, setConvWeightTo] = useState<WeightUnitType>("Gram");

  const [bdRates, setBdRates] = useState(() => getStoredBangladeshRates().rates);
  const [indiaRates, setIndiaRates] = useState(() => getStoredIndiaRates().rates);
  const [globalRatesMap, setGlobalRatesMap] = useState(() => getStoredGlobalCountryRates());

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Live Gold Calculator - Calculate Gold Price by Karat & Weight | GoldMonitor.org";
    
    const unsubscribeBd = subscribeToGoldPriceUpdates((data) => {
      setBdRates(data.rates);
    });
    const unsubscribeIn = subscribeToIndiaGoldPriceUpdates((data) => {
      setIndiaRates(data.rates);
    });
    const unsubscribeGlobal = subscribeToGlobalCountryRates((data) => {
      setGlobalRatesMap(data);
    });

    return () => {
      unsubscribeBd();
      unsubscribeIn();
      unsubscribeGlobal();
    };
  }, []);

  const country = useMemo(() => {
    return initialCountries.find((c) => c.code === selectedCountryCode) || initialCountries[0];
  }, [selectedCountryCode]);

  // If country is Bangladesh and purity is 24K, default to 22K (Jewellery standard)
  useEffect(() => {
    if (selectedCountryCode === "BD" && purity === "24K") {
      setPurity("22K");
    }
  }, [selectedCountryCode, purity]);

  // Derive current rate per gram in local currency
  const currentRatePerGram = useMemo(() => {
    const pKey = purity === "24K" ? "24k" : purity === "22K" ? "22k" : purity === "21K" ? "21k" : purity === "18K" ? "18k" : "silver";
    
    if (selectedCountryCode === "BD") {
      if (purity === "Silver") return bdRates.silver?.pricePerGram || 240;
      return bdRates[pKey]?.pricePerGram || 19125;
    } 
    
    if (selectedCountryCode === "IN") {
      if (purity === "Silver") return indiaRates.silver?.pricePerGram || 95;
      return indiaRates[pKey]?.pricePerGram || 13114;
    }

    const synced = globalRatesMap[selectedCountryCode];
    if (synced && synced.rates && synced.rates[pKey as keyof typeof synced.rates] !== undefined) {
      return synced.rates[pKey as keyof typeof synced.rates] as number;
    }

    const config = COUNTRY_SEO_CONFIGS[selectedCountryCode] || COUNTRY_SEO_CONFIGS["US"];
    return (config.rates[pKey as keyof typeof config.rates] as number) || 75.32;
  }, [selectedCountryCode, purity, bdRates, indiaRates, globalRatesMap]);

  // Calculations
  const calculations = useMemo(() => {
    const gramFactor = UNIT_CONVERSIONS_TO_GRAM[weightUnit] || 1.0;
    const totalGrams = (weightAmount || 0) * gramFactor;
    const totalVori = totalGrams / 11.6638;

    const pureGoldValue = totalGrams * currentRatePerGram;
    const makingValue = pureGoldValue * ((makingChargePct || 0) / 100);

    let taxValue = 0;
    if (selectedCountryCode === "BD") {
      // Bangladesh Statutory Fixed VAT:
      // Gold: Tk 2,500 per bhori (11.664 g)
      // Silver: Tk 100 per bhori (11.664 g)
      if (purity === "Silver") {
        taxValue = totalVori * 100;
      } else {
        taxValue = totalVori * 2500;
      }
    } else {
      taxValue = (pureGoldValue + makingValue) * ((taxPercent || 0) / 100);
    }

    const totalPayable = pureGoldValue + makingValue + taxValue;
    const ratePerVori = currentRatePerGram * 11.6638;
    const ratePerOunce = currentRatePerGram * 31.1035;

    return {
      totalGrams,
      totalVori,
      pureGoldValue,
      makingValue,
      taxValue,
      totalPayable,
      ratePerVori,
      ratePerOunce,
    };
  }, [weightAmount, weightUnit, currentRatePerGram, makingChargePct, taxPercent, selectedCountryCode, purity]);

  // Converted weight calculation
  const convertedWeightResult = useMemo(() => {
    const grams = (convWeightVal || 0) * (UNIT_CONVERSIONS_TO_GRAM[convWeightFrom] || 1.0);
    const targetFactor = UNIT_CONVERSIONS_TO_GRAM[convWeightTo] || 1.0;
    return grams / targetFactor;
  }, [convWeightVal, convWeightFrom, convWeightTo]);

  const handleCopyQuotation = () => {
    const text = `Gold Valuation Summary (${country.name})
Purity: ${purity}
Weight: ${weightAmount} ${weightUnit} (${calculations.totalGrams.toFixed(2)} g)
Live Rate: ${country.symbol} ${currentRatePerGram.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / g
Pure Gold Value: ${country.symbol} ${calculations.pureGoldValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Making Charges: ${country.symbol} ${calculations.makingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Estimated Tax: ${country.symbol} ${calculations.taxValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Total Payable: ${country.symbol} ${calculations.totalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Verified on GoldMonitor.org`;

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const buildCurrentSlipData = (): ValuationSlipData => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const slipId = `GM-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
    const generatedAt = now.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const purityPctMap: Record<PurityType, string> = {
      "24K": "99.9%",
      "22K": "91.6%",
      "21K": "87.5%",
      "18K": "75.0%",
      "Silver": "99.9%",
    };

    return {
      slipId,
      generatedAt,
      countryName: country.name,
      countryCode: country.code,
      currencyCode: country.currency,
      currencySymbol: country.symbol,
      purity,
      purityPct: purityPctMap[purity],
      weightAmount: weightAmount || 0,
      weightUnit,
      totalGrams: calculations.totalGrams,
      ratePerGram: currentRatePerGram,
      ratePerVori: calculations.ratePerVori,
      ratePerOunce: calculations.ratePerOunce,
      pureGoldValue: calculations.pureGoldValue,
      makingChargePct: makingChargePct || 0,
      makingValue: calculations.makingValue,
      taxLabel:
        selectedCountryCode === "BD"
          ? `Estimated VAT / Tax (Fixed NBR)`
          : `Estimated VAT / Tax (${taxPercent || 0}%)`,
      taxValue: calculations.taxValue,
      totalPayable: calculations.totalPayable,
    };
  };

  const handlePrintSlip = () => {
    window.print();
  };

  const handleExportSlip = async (format: SlipExportFormat) => {
    setExportError(null);
    setExportingFormat(format);
    try {
      await downloadValuationSlip(buildCurrentSlipData(), format);
      setExportedFormat(format);
      setTimeout(() => {
        setExportedFormat((prev) => (prev === format ? null : prev));
      }, 2500);
    } catch {
      setExportError(`Unable to generate ${format.toUpperCase()} slip. Please try again.`);
    } finally {
      setExportingFormat(null);
    }
  };

  const printSlipMeta = useMemo(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      slipId: `GM-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${selectedCountryCode}-${purity}`,
      generatedAt: now.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  }, [selectedCountryCode, purity, weightAmount, weightUnit, makingChargePct, taxPercent]);

  return (
    <>
    <div className="bg-[#f8f9fc] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 min-h-screen transition-colors duration-200 print:hidden">
      {/* Top Navbar */}
      <HeaderNavbar activeScreen="calculator" onNavigateToScreen={onNavigateToScreen} />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
        
        {/* Breadcrumb Navigation: Home > Calculator */}
        <Breadcrumb
          onNavigateToScreen={onNavigateToScreen}
          items={[
            { label: "Home", screen: "prices" },
            { label: "Calculator", isCurrent: true }
          ]}
        />

        {/* Header Title Section */}
        <section className="text-center sm:text-left space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Instant Spot Rate Valuation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Gold Price Calculator
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
            Calculate accurate gold jewellery and bullion valuation with live market spot prices, karat selections, weight units, making charges, and statutory taxes.
          </p>
        </section>

        {/* Main 2-Column Calculator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Interactive Inputs (8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-6 lg:p-8 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-6">
            
            {/* Country Selector Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Select Target Country / Currency</span>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">Live Synced</span>
              </label>
              <div className="relative">
                <select
                  value={selectedCountryCode}
                  onChange={(e) => setSelectedCountryCode(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-12 text-sm font-bold px-4 pr-10 text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none appearance-none cursor-pointer"
                >
                  {initialCountries.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100">
                      {c.name} ({c.currency} - {c.symbol})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 1. Gold Purity / Karat Selector Tabs (Clean 1-Row Grid) */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Gold Purity / Karat</span>
                <span className="text-[10px] font-mono text-slate-400">Rate: {country.symbol} {currentRatePerGram.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/g</span>
              </label>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {(["24K", "22K", "21K", "18K", "Silver"] as PurityType[]).map((p) => {
                  const isSelected = purity === p;
                  const purityPctMap: Record<PurityType, string> = {
                    "24K": "99.9%",
                    "22K": "91.6%",
                    "21K": "87.5%",
                    "18K": "75.0%",
                    "Silver": "99.9%",
                  };
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPurity(p)}
                      className={`py-2 px-1 sm:py-2.5 sm:px-2 rounded-xl text-xs font-bold transition-all border text-center flex flex-col items-center justify-center cursor-pointer ${
                        isSelected
                          ? "bg-amber-500/10 dark:bg-amber-500/20 border-amber-500 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/30"
                          : "bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-extrabold">{p}</span>
                      <span className="text-[9px] sm:text-[10px] opacity-75">{purityPctMap[p]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Weight Unit Tabs */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                Select Weight Unit
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {(["Gram", "Vori", "Tola", "Ounce", "Troy Ounce", "Kilogram"] as WeightUnitType[]).map((u) => {
                  const isSelected = weightUnit === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setWeightUnit(u)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer ${
                        isSelected
                          ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm"
                          : "bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {u}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Weight Amount with +/- Stepper */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Enter Weight Amount ({weightUnit})</span>
                <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                  = {calculations.totalGrams.toFixed(3)} Grams
                </span>
              </label>
              
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeightAmount((prev) => Math.max(0.1, parseFloat((prev - 1).toFixed(2))))}
                  className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-white font-black text-lg flex items-center justify-center transition-all cursor-pointer select-none active:scale-95"
                >
                  -
                </button>
                <div className="relative flex-1">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={weightAmount === 0 ? "" : weightAmount}
                    onChange={(e) => setWeightAmount(parseFloat(e.target.value) || 0)}
                    placeholder="Enter weight"
                    className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-12 text-base sm:text-lg font-bold px-4 text-center text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setWeightAmount((prev) => parseFloat((prev + 1).toFixed(2)))}
                  className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-white font-black text-lg flex items-center justify-center transition-all cursor-pointer select-none active:scale-95"
                >
                  +
                </button>
              </div>
            </div>

            {/* 4. Making Charges & Tax / VAT (Always visible in 1 line on mobile & desktop) */}
            <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                {/* Making Charges */}
                <div className="space-y-1.5">
                  <label className="text-[11px] sm:text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider truncate block">
                    Making Charge (%)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={makingChargePct}
                      onChange={(e) => setMakingChargePct(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-11 px-3 text-xs sm:text-sm font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                    />
                    <span className="text-xs font-bold text-slate-400 shrink-0">%</span>
                  </div>
                </div>

                {/* Tax / VAT */}
                <div className="space-y-1.5">
                  <label className="text-[11px] sm:text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider truncate block">
                    {selectedCountryCode === "BD" ? "VAT (Fixed NBR)" : "Tax / VAT (%)"}
                  </label>
                  {selectedCountryCode === "BD" ? (
                    <div className="w-full bg-slate-100 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-11 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center justify-between">
                      <span className="truncate">{purity === "Silver" ? "৳100/Vori" : "৳2,500/Vori"}</span>
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 ml-1" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={taxPercent}
                        onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                        className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-11 px-3 text-xs sm:text-sm font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                      />
                      <span className="text-xs font-bold text-slate-400 shrink-0">%</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: High-Impact Valuation Card & Price Summary (4 cols) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-6">
            
            {/* Primary Valuation Summary Card */}
            <div className="bg-gradient-to-br from-[#0c1e34] via-[#112948] to-[#071322] text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-slate-700/50 relative overflow-hidden">
              
              {/* Background Accent glow */}
              <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between mb-5 relative z-10">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-amber-400" />
                  <span className="text-xs font-black uppercase tracking-widest text-amber-400">Valuation Slip</span>
                </div>
                <span className="text-xs font-bold bg-white/10 px-2.5 py-1 rounded-full text-slate-300">
                  {country.code} • {purity}
                </span>
              </div>

              {/* Total Payable Box */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6 relative z-10 backdrop-blur-sm">
                <span className="text-[11px] uppercase font-bold text-slate-400 block mb-1">
                  Total Estimated Amount
                </span>
                <div className="text-3xl sm:text-4xl font-black font-mono text-amber-400 tracking-tight">
                  {country.symbol} {calculations.totalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 font-medium flex items-center justify-between">
                  <span>Weight: {weightAmount} {weightUnit}</span>
                  <span>({calculations.totalGrams.toFixed(2)} g)</span>
                </div>
              </div>

              {/* Itemized Breakdown Table */}
              <div className="space-y-3 mb-6 relative z-10 text-xs sm:text-sm">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Pure Gold Value</span>
                  <span className="font-mono font-bold text-white">
                    {country.symbol} {calculations.pureGoldValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>Making / Wastage ({makingChargePct}%)</span>
                  <span className="font-mono font-bold text-white">
                    {country.symbol} {calculations.makingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>Estimated VAT / Tax {selectedCountryCode === "BD" ? "(Fixed)" : `(${taxPercent}%)`}</span>
                  <span className="font-mono font-bold text-white">
                    {country.symbol} {calculations.taxValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-between items-center text-slate-300 text-xs">
                  <span>Spot Rate / Gram</span>
                  <span className="font-mono font-bold text-amber-400">
                    {country.symbol} {currentRatePerGram.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-300 text-xs">
                  <span>Spot Rate / Vori (Bhori)</span>
                  <span className="font-mono font-bold text-amber-400">
                    {country.symbol} {calculations.ratePerVori.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 relative z-10">
                <button
                  type="button"
                  onClick={handleCopyQuotation}
                  className="py-3 px-4 bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-300" />}
                  <span>{copied ? "Copied!" : "Copy Slip"}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintSlip}
                  className="py-3 px-4 bg-[#c8a23b] hover:bg-[#b59132] active:scale-95 text-slate-950 font-black text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Slip</span>
                </button>
              </div>

              {/* Direct File Downloads (PDF, PNG, JPG, GIF) */}
              <div className="pt-4 mt-4 border-t border-white/10 space-y-2.5 relative z-10">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Download Slip File</span>
                  </span>
                  {exportedFormat && (
                    <span className="text-emerald-400 font-bold">
                      {exportedFormat.toUpperCase()} Downloaded
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: "pdf", label: "PDF" },
                      { id: "png", label: "PNG" },
                      { id: "jpg", label: "JPG" },
                      { id: "gif", label: "GIF" },
                    ] as const
                  ).map((fmt) => {
                    const isBusy = exportingFormat === fmt.id;
                    const isDone = exportedFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        disabled={exportingFormat !== null}
                        onClick={() => handleExportSlip(fmt.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                          isDone
                            ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                            : "bg-white/8 hover:bg-amber-400/20 border-white/15 hover:border-amber-400/50 text-white"
                        }`}
                        title={`Download Valuation Slip as ${fmt.label}`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                        ) : isDone ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Download className="w-3 h-3 text-amber-400" />
                        )}
                        <span>{fmt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {exportError && (
                  <p className="text-[11px] text-red-300 text-center">{exportError}</p>
                )}
              </div>

              <p className="text-[10px] text-center text-slate-400 mt-4 italic">
                * Prices calculated dynamically using verified spot feeds on GoldMonitor.org.
              </p>
            </div>

            {/* Quick Benchmark Comparison Panel */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  <span>Market Karat Comparison</span>
                </span>
                <span className="text-[10px] text-slate-400">1 Gram Basis</span>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { k: "24K", mult: 24/24 },
                  { k: "22K", mult: 22/24 },
                  { k: "21K", mult: 21/24 },
                  { k: "18K", mult: 18/24 },
                ].map((item) => {
                  const estRate = (currentRatePerGram / (purity === "22K" ? 22/24 : purity === "21K" ? 21/24 : purity === "18K" ? 18/24 : 1)) * item.mult;
                  return (
                    <div key={item.k} className="flex justify-between items-center py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/50">
                      <span className="font-bold text-slate-700 dark:text-zinc-300">{item.k} Gold</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {country.symbol} {estRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

        {/* Dynamic Weight Converter & Currency Utility (Fully Interactive) */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          
          {/* 1. Real-Time Weight Converter Tool */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-500" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Live Gold Weight Converter
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-center">
              <div className="sm:col-span-2 space-y-1.5">
                <input
                  type="number"
                  min="0"
                  value={convWeightVal}
                  onChange={(e) => setConvWeightVal(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl h-11 px-3 text-sm font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                />
                <select
                  value={convWeightFrom}
                  onChange={(e) => setConvWeightFrom(e.target.value as WeightUnitType)}
                  className="w-full bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg h-9 px-2 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  {(["Gram", "Vori", "Tola", "Ounce", "Troy Ounce", "Kilogram"] as WeightUnitType[]).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const temp = convWeightFrom;
                    setConvWeightFrom(convWeightTo);
                    setConvWeightTo(temp);
                  }}
                  className="p-2 rounded-full bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/10 text-slate-600 dark:text-zinc-300 hover:text-amber-600 transition-all"
                  title="Swap Units"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <input
                  type="text"
                  readOnly
                  value={convertedWeightResult.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                  className="w-full bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl h-11 px-3 text-sm font-extrabold text-amber-700 dark:text-amber-300 font-mono"
                />
                <select
                  value={convWeightTo}
                  onChange={(e) => setConvWeightTo(e.target.value as WeightUnitType)}
                  className="w-full bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg h-9 px-2 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  {(["Gram", "Vori", "Tola", "Ounce", "Troy Ounce", "Kilogram"] as WeightUnitType[]).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              1 Vori (Bhori) = 11.6638 Grams • 1 Troy Ounce = 31.1035 Grams • 1 Tola = 11.6638 Grams
            </p>
          </div>

          {/* 2. Security & Compliance Guarantee */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Institutional Accuracy Standard
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                  All bullion prices and jewellery metrics reflect standard international LBMA spot indices, national jewelers association rates (such as BAJUS in Bangladesh and IBJA in India), and statutory tax guidelines.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => onNavigateToScreen("prices")}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-[#c8a23b] hover:text-white text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                View Live Prices
              </button>
              <button
                onClick={() => onNavigateToScreen("countries")}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-[#c8a23b] hover:text-white text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Country Directory
              </button>
            </div>
          </div>

        </section>

      </main>

      {/* Shared Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>

    {/* Dedicated Print-Only Official Valuation Slip (NO Header, NO Footer, NO Input Controls) */}
    <div className="hidden print:block bg-white text-slate-900 p-0 m-0">
      <div className="max-w-[680px] mx-auto border border-slate-200 rounded-2xl overflow-hidden bg-white">
        {/* Top Gold Accent Bar */}
        <div className="h-2 w-full bg-gradient-to-r from-[#b5891b] via-[#f59e0b] to-[#9a7311]" />

        <div className="p-8 space-y-6">
          {/* Receipt Header */}
          <div className="flex items-start justify-between border-b border-slate-200 pb-5">
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-slate-900">
                GoldMonitor<span className="text-[#b5891b]">.org</span>
              </div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mt-0.5">
                Official Gold Valuation Slip
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-xs font-bold text-slate-900">
                REF: {printSlipMeta.slipId}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {printSlipMeta.generatedAt}
              </div>
            </div>
          </div>

          {/* Market & Asset Specification Grid */}
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Market / Currency
              </span>
              <span className="font-bold text-slate-900">
                {country.name} ({country.currency})
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Metal &amp; Purity
              </span>
              <span className="font-bold text-slate-900">
                {purity}{purity === "Silver" ? "" : " Gold"} ({purity === "24K" ? "99.9%" : purity === "22K" ? "91.6%" : purity === "21K" ? "87.5%" : purity === "18K" ? "75.0%" : "99.9%"})
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Entered Weight
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {weightAmount} {weightUnit} ({calculations.totalGrams.toFixed(3)} g)
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Live Spot Rate / Gram
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {country.symbol} {currentRatePerGram.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Highlighted Total Payable Card */}
          <div className="rounded-2xl bg-[#0c1e34] text-white p-6 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block mb-1">
                Total Estimated Payable
              </span>
              <div className="text-3xl font-black font-mono text-amber-400 tabular-nums">
                {country.symbol} {calculations.totalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs text-slate-300 mt-1.5">
                Weight: {weightAmount} {weightUnit} ({calculations.totalGrams.toFixed(2)} g) • Purity: {purity}
              </div>
            </div>
            <div className="px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-slate-200 self-start">
              {country.code} • {purity}
            </div>
          </div>

          {/* Itemized Breakdown */}
          <div className="space-y-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Valuation Breakdown
            </h2>
            <div className="divide-y divide-slate-100 border-t border-b border-slate-200 text-sm">
              <div className="py-2.5 flex justify-between items-center">
                <span className="font-medium text-slate-700">
                  Pure {purity === "Silver" ? "Silver" : "Gold"} Value ({calculations.totalGrams.toFixed(2)} g)
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {country.symbol} {calculations.pureGoldValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="py-2.5 flex justify-between items-center">
                <span className="font-medium text-slate-700">
                  Making / Wastage Charge ({makingChargePct}%)
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {country.symbol} {calculations.makingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="py-2.5 flex justify-between items-center">
                <span className="font-medium text-slate-700">
                  Estimated VAT / Tax {selectedCountryCode === "BD" ? "(Fixed NBR)" : `(${taxPercent}%)`}
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {country.symbol} {calculations.taxValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="py-2.5 flex justify-between items-center text-xs text-slate-600">
                <span>Spot Rate / Gram</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {country.symbol} {currentRatePerGram.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="py-2.5 flex justify-between items-center text-xs text-slate-600">
                <span>Spot Rate / Vori (Bhori)</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {country.symbol} {calculations.ratePerVori.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="py-2.5 flex justify-between items-center text-xs text-slate-600">
                <span>Spot Rate / Troy Ounce</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {country.symbol} {calculations.ratePerOunce.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Grand Total Bar */}
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 flex items-center justify-between">
            <span className="font-extrabold text-sm text-amber-950 uppercase tracking-wide">
              Total Payable Amount
            </span>
            <span className="font-mono font-black text-lg text-amber-950 tabular-nums">
              {country.symbol} {calculations.totalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* Receipt Footer */}
          <div className="pt-3 border-t border-slate-200 text-center space-y-1">
            <p className="text-[11px] font-semibold text-slate-600">
              Calculated dynamically using verified spot feeds on GoldMonitor.org
            </p>
            <p className="text-[10px] text-slate-400">
              Indicative bullion &amp; jewellery valuation receipt. Confirm final retail invoice at purchase.
            </p>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
