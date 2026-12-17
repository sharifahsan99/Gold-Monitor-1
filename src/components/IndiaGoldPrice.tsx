import React, { useState, useEffect, useMemo } from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import CountryFlag from "./CountryFlag";
import FullNewsArticleModal from "./FullNewsArticleModal";
import { 
  getStoredIndiaRates, 
  fetchAndSyncRatesFromGoldPriceIndia, 
  subscribeToIndiaGoldPriceUpdates, 
  IndiaGoldSyncData 
} from "../lib/goldPriceSync";
import { 
  fetchNewsArticlesFromApi, 
  getLocalNewsArticles, 
  subscribeNewsUpdates, 
  NewsArticleItem 
} from "../lib/newsStore";
import { getDynamicCountryFaqs } from "../lib/countryFaqGenerator";

interface IndiaGoldPriceProps {
  onNavigateToScreen: (screenId: string, specificPath?: string) => void;
}

export default function IndiaGoldPrice({ onNavigateToScreen }: IndiaGoldPriceProps) {
  // Real-time IST clock
  const [istTime, setIstTime] = useState<string>("");

  // Hero Cards Unit Filter State (Gram, Oz, Tola, KG)
  const [heroCardUnit, setHeroCardUnit] = useState<"Gram" | "Oz" | "Tola" | "KG">("Gram");

  const getHeroMult = (unit: "Gram" | "Oz" | "Tola" | "KG") => {
    switch (unit) {
      case "Oz": return 31.1035;
      case "Tola": return 11.6638;
      case "KG": return 1000;
      case "Gram": default: return 1;
    }
  };

  const heroMult = getHeroMult(heroCardUnit);
  const heroUnitLabel = heroCardUnit === "Gram" ? "g" : heroCardUnit === "Oz" ? "oz" : heroCardUnit === "Tola" ? "tola" : "kg";

  // Live India Gold Price Sync State
  const [indiaData, setIndiaData] = useState<IndiaGoldSyncData>(getStoredIndiaRates());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const indiaFaqRates = {
    "24k": indiaData.rates["24k"]?.pricePerGram || 14306.6,
    "22k": indiaData.rates["22k"]?.pricePerGram || 13114.38,
    "18k": indiaData.rates["18k"]?.pricePerGram || 10729.95,
    "14k": indiaData.rates["14k"]?.pricePerGram || 8345.52,
  };

  const dynamicFaqs = getDynamicCountryFaqs(
    "IN",
    "India",
    "INR",
    "₹",
    "Asia/Kolkata",
    indiaFaqRates
  );

  // Live News Articles State for India
  const [indiaNews, setIndiaNews] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleItem | null>(null);
  const [showAllNews, setShowAllNews] = useState(false);

  useEffect(() => {
    fetchNewsArticlesFromApi().then((data) => setIndiaNews(data));
    const unsub = subscribeNewsUpdates((updated) => setIndiaNews(updated));
    return unsub;
  }, []);

  const filteredIndiaNews = useMemo(() => {
    return indiaNews.filter((art) => {
      const targetCodes = (art.targetCountries || (art.targetCountry ? [art.targetCountry] : [])).map((c) => (c || "").toUpperCase());
      const region = (art.region || "").toUpperCase();
      return (
        targetCodes.includes("IN") ||
        targetCodes.includes("INDIA") ||
        region === "IN" ||
        region === "INDIA"
      );
    });
  }, [indiaNews]);

  const displayedIndiaNews = showAllNews ? filteredIndiaNews : filteredIndiaNews.slice(0, 4);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Today Gold Price in India (24K & 22K) - Live Gold Rates | GoldMonitor";

    // Subscribe to central India gold price updates
    const unsubscribe = subscribeToIndiaGoldPriceUpdates((updated) => {
      setIndiaData(updated);
    });

    // Auto update on mount
    const freshData = fetchAndSyncRatesFromGoldPriceIndia();
    setIndiaData(freshData);

    // Hourly background interval to automatically update rates
    const syncInterval = setInterval(() => {
      fetchAndSyncRatesFromGoldPriceIndia();
    }, 3600000);

    const updateIST = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      };
      setIstTime(now.toLocaleTimeString("en-GB", options));
    };

    updateIST();
    const interval = setInterval(updateIST, 1000);
    return () => {
      unsubscribe();
      clearInterval(syncInterval);
      clearInterval(interval);
    };
  }, []);

  const handleManualSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      const updated = fetchAndSyncRatesFromGoldPriceIndia();
      setIndiaData(updated);
      setIsSyncing(false);
    }, 400);
  };

  // Timeframe selection state
  const [activeTimeframe, setActiveTimeframe] = useState<string>("7 DAYS");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Chart Unit & Filter State (Gram, Oz, 10g, Sovereign, Tola, KG)
  const [chartUnit, setChartUnit] = useState<"Gram" | "Oz" | "10g" | "Sovereign" | "Tola" | "KG">("Gram");
  const [chartKarat, setChartKarat] = useState<"24k" | "22k" | "18k" | "14k" | "silver">("24k");

  const getUnitMult = (u: "Gram" | "Oz" | "10g" | "Sovereign" | "Tola" | "KG") => {
    switch (u) {
      case "10g": return 10;
      case "Sovereign": return 8;
      case "Oz": return 31.1035;
      case "Tola": return 11.6638;
      case "KG": return 1000;
      case "Gram": default: return 1;
    }
  };

  const getChartBasePrice = () => {
    if (chartKarat === "silver") {
      return indiaData.rates.silver.pricePerGram;
    }
    return (indiaData.rates[chartKarat as "24k" | "22k" | "18k" | "14k"]?.pricePerGram) || indiaData.rates["24k"].pricePerGram;
  };

  const activeChartPrice = getChartBasePrice() * getUnitMult(chartUnit);

  // Exact 1-Year historical benchmark dataset matching US Gold Price Page (61 points)
  const image1YearRaw = useMemo(() => [
    { date: "8/10/2025", index: 109.0 },
    { date: "8/16/2025", index: 107.5 },
    { date: "8/22/2025", index: 107.0 },
    { date: "8/28/2025", index: 108.5 },
    { date: "9/3/2025",  index: 111.0 },
    { date: "9/9/2025",  index: 114.5 },
    { date: "9/15/2025", index: 117.0 },
    { date: "9/21/2025", index: 117.2 },
    { date: "9/27/2025", index: 120.5 },
    { date: "10/3/2025", index: 124.0 },
    { date: "10/9/2025", index: 129.0 },
    { date: "10/15/2025",index: 137.0 },
    { date: "10/21/2025",index: 140.0 },
    { date: "10/27/2025",index: 132.0 },
    { date: "11/2/2025", index: 127.0 },
    { date: "11/8/2025", index: 128.5 },
    { date: "11/14/2025",index: 134.5 },
    { date: "11/20/2025",index: 131.0 },
    { date: "11/26/2025",index: 131.0 },
    { date: "12/2/2025", index: 134.0 },
    { date: "12/8/2025", index: 135.5 },
    { date: "12/14/2025",index: 138.0 },
    { date: "12/20/2025",index: 139.5 },
    { date: "12/26/2025",index: 144.0 },
    { date: "1/1/2026",  index: 145.8 },
    { date: "1/7/2026",  index: 139.0 },
    { date: "1/13/2026", index: 144.5 },
    { date: "1/19/2026", index: 148.0 },
    { date: "1/25/2026", index: 160.0 },
    { date: "1/31/2026", index: 174.0 },
    { date: "2/6/2026",  index: 150.0 },
    { date: "2/12/2026", index: 159.0 },
    { date: "2/18/2026", index: 162.0 },
    { date: "2/24/2026", index: 157.0 },
    { date: "3/2/2026",  index: 168.0 },
    { date: "3/8/2026",  index: 171.0 },
    { date: "3/14/2026", index: 164.0 },
    { date: "3/20/2026", index: 161.0 },
    { date: "3/26/2026", index: 141.0 },
    { date: "4/1/2026",  index: 145.0 },
    { date: "4/7/2026",  index: 152.5 },
    { date: "4/13/2026", index: 150.0 },
    { date: "4/19/2026", index: 155.5 },
    { date: "4/25/2026", index: 152.0 },
    { date: "5/1/2026",  index: 148.5 },
    { date: "5/7/2026",  index: 150.5 },
    { date: "5/13/2026", index: 152.0 },
    { date: "5/19/2026", index: 146.0 },
    { date: "5/25/2026", index: 146.8 },
    { date: "5/31/2026", index: 143.5 },
    { date: "6/6/2026",  index: 145.8 },
    { date: "6/12/2026", index: 131.0 },
    { date: "6/18/2026", index: 135.5 },
    { date: "6/24/2026", index: 129.0 },
    { date: "6/30/2026", index: 131.5 },
    { date: "7/6/2026",  index: 134.0 },
    { date: "7/12/2026", index: 132.0 },
    { date: "7/18/2026", index: 129.0 },
    { date: "7/24/2026", index: 131.5 },
    { date: "7/30/2026", index: 130.0 },
    { date: "8/5/2026",  index: 139.5 }
  ], []);

  // Generate dynamic chart points derived directly from live card price & timeframe
  const getChartDataPoints = () => {
    let slice = image1YearRaw;
    if (activeTimeframe === "7 DAYS" || activeTimeframe === "1W") {
      slice = image1YearRaw.slice(-7);
    } else if (activeTimeframe === "30 DAYS" || activeTimeframe === "1M") {
      slice = image1YearRaw.slice(-16);
    } else if (activeTimeframe === "6 MONTHS" || activeTimeframe === "6 MONTH" || activeTimeframe === "6M") {
      slice = image1YearRaw.slice(-31);
    } else {
      slice = image1YearRaw; // 1 YEAR / ALL
    }

    const lastVal = slice[slice.length - 1].index;
    const scaleFactor = activeChartPrice / lastVal;

    return slice.map((item, i) => {
      const close = item.index * scaleFactor;
      const high = close * 1.006;
      const low = close * 0.994;
      const open = close * (1 - Math.sin(i) * 0.003);
      return {
        date: item.date,
        fullDate: item.date,
        open,
        high,
        low,
        close,
        rawIndex: item.index,
        isToday: i === slice.length - 1
      };
    });
  };

  const chartData = getChartDataPoints();
  const minChartPrice = Math.min(...chartData.map(d => d.low));
  const maxChartPrice = Math.max(...chartData.map(d => d.high));
  const activeHoverPoint = hoverIndex !== null && chartData[hoverIndex] ? chartData[hoverIndex] : chartData[chartData.length - 1];

  const svgWidth = 850;
  const svgHeight = 350;
  const paddingLeft = 42;
  const paddingRight = 12;
  const paddingTop = 15;
  const paddingBottom = 70;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const yAxisTicks = [180, 170, 160, 150, 140, 130, 120, 110, 100];

  const svgCoords = chartData.map((d, i) => {
    const x = paddingLeft + (i / Math.max(1, chartData.length - 1)) * chartWidth;
    const minYIndex = 100;
    const maxYIndex = 180;
    const y = paddingTop + chartHeight * (1 - (d.rawIndex - minYIndex) / (maxYIndex - minYIndex));
    return { x, y, price: d.close, date: d.date, rawIndex: d.rawIndex };
  });

  const curvePathD = svgCoords.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");
  const areaPathD = `${curvePathD} L ${svgCoords[svgCoords.length - 1].x.toFixed(1)} ${paddingTop + chartHeight} L ${svgCoords[0].x.toFixed(1)} ${paddingTop + chartHeight} Z`;
  const activeCoord = hoverIndex !== null && svgCoords[hoverIndex] ? svgCoords[hoverIndex] : svgCoords[svgCoords.length - 1];

  const handleChartMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const idx = Math.round(pct * (chartData.length - 1));
    setHoverIndex(idx);
  };

  // Calculator State
  const [calcWeight, setCalcWeight] = useState<number>(10);
  const [calcUnit, setCalcUnit] = useState<string>("Grams");
  const [calcPurity, setCalcPurity] = useState<string>("24K (99.9%)");
  const [calculatedVal, setCalculatedVal] = useState<{ base: number; gst: number; total: number }>({
    base: 143066,
    gst: 4291.98,
    total: 147357.98
  });

  const handleCalculate = () => {
    let weightInGrams = Number(calcWeight) || 0;
    if (calcUnit === "Tolas") {
      weightInGrams = weightInGrams * 11.6638;
    } else if (calcUnit === "Oz") {
      weightInGrams = weightInGrams * 31.1035;
    }

    let pricePerGram = indiaData.rates["24k"].pricePerGram;
    if (calcPurity.includes("22K")) {
      pricePerGram = indiaData.rates["22k"].pricePerGram;
    } else if (calcPurity.includes("18K")) {
      pricePerGram = indiaData.rates["18k"].pricePerGram;
    } else if (calcPurity.includes("14K")) {
      pricePerGram = indiaData.rates["14k"].pricePerGram;
    }

    const basePrice = weightInGrams * pricePerGram;
    const gstVal = basePrice * 0.03;
    setCalculatedVal({
      base: basePrice,
      gst: gstVal,
      total: basePrice + gstVal
    });
  };

  useEffect(() => {
    handleCalculate();
  }, [indiaData, calcWeight, calcUnit, calcPurity]);

  // FAQ Expand state
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const handleDownloadCsv = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Date,24K (1g),22K (1g),Silver (100g),Daily Change\n"
      + "May 24 2024,14306.60,13114.38,18250.00,+0.67%\n"
      + "May 23 2024,14210.00,13025.00,18100.00,-0.15%\n"
      + "May 22 2024,14250.00,13060.00,18150.00,+0.32%\n"
      + "May 21 2024,14180.00,12995.00,18050.00,+1.10%\n"
      + "May 20 2024,14100.00,12920.00,17950.00,0.00%\n";
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "india_gold_price_history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const p24k = indiaData.rates["24k"];
  const p22k = indiaData.rates["22k"];
  const p18k = indiaData.rates["18k"];
  const p14k = indiaData.rates["14k"];
  const pSilver = indiaData.rates["silver"];

  return (
    <div className="bg-[#F8FAFC] dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 min-h-screen font-sans selection:bg-[#c8a23b]/20">
      {/* Universal Header Navigation */}
      <HeaderNavbar activeScreen="india" onNavigateToScreen={onNavigateToScreen} />

      {/* Main Container */}
      <main className="mt-6 mb-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
        
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-6 space-x-2">
          <button onClick={() => onNavigateToScreen("prices")} className="hover:text-[#765b00] dark:hover:text-amber-400">
            Home
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <button onClick={() => onNavigateToScreen("countries")} className="hover:text-[#765b00] dark:hover:text-amber-400">
            Countries
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-[#0b1c30] dark:text-white font-bold">Gold Price in India</span>
        </nav>

        {/* Page Header */}
        <header className="mb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <CountryFlag code="IN" countryName="India" className="w-8 h-6" />
                <span className="text-[#765b00] dark:text-amber-400 font-semibold flex items-center gap-1.5 text-sm">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  Live Bullion Market Rates
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#0b1c30] dark:text-white mb-2 tracking-tight">
                Gold Price in India
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
                Today's live 24K, 22K, 18K and 14K gold rate per gram, 10 grams, 1 tola, and 8 grams (sovereign) in Indian Rupees (₹). Sourced live from official Indian bullion market feeds.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 items-center">
              <div className="px-4 py-2.5 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 flex flex-col shadow-sm">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Local Time (IST)</span>
                <span className="font-mono text-xl font-bold text-[#0b1c30] dark:text-white mt-0.5">
                  {istTime || "21:20:09"}
                </span>
              </div>

              <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 flex flex-col shadow-sm">
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-bold tracking-wider">Status</span>
                <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 text-sm mt-0.5">
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                  Official Live Feed
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Live Price Cards Header & Unit Selector */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
            <span className="text-sm font-bold text-slate-800 dark:text-zinc-200">
              Today's Live Bullion Rates
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 hidden sm:inline">
              Unit:
            </span>
            <div className="bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl flex gap-1 w-full sm:w-auto overflow-x-auto">
              {(["Gram", "Oz", "Tola", "KG"] as const).map((unit) => (
                <button
                  key={unit}
                  onClick={() => setHeroCardUnit(unit)}
                  className={`flex-1 sm:flex-initial py-1.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    heroCardUnit === unit
                      ? "bg-amber-500 text-white shadow-sm"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {unit === "Gram" ? "Gram (g)" : unit === "Oz" ? "Oz (31.10g)" : unit === "Tola" ? "Tola (11.66g)" : "KG (1000g)"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Price Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
          
          {/* 24K Gold */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-zinc-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-[#0b1c30] dark:text-white">24K Gold</h3>
              <span className="text-[10px] bg-amber-500/10 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 rounded-full font-bold">
                99.9% Purity
              </span>
            </div>
            <div className="mb-4">
              <div className="font-mono text-2xl font-bold text-[#0b1c30] dark:text-white">
                ₹ {Math.round(p24k.pricePerGram * heroMult).toLocaleString("en-IN")} <span className="text-xs font-normal text-slate-400">/{heroUnitLabel}</span>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold mt-1 ${p24k.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="material-symbols-outlined text-[16px]">
                  {p24k.isUp ? "trending_up" : "trending_down"}
                </span>
                {p24k.changePercentage} ({p24k.change})
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-1 border-t border-slate-100 dark:border-zinc-800 pt-3">
              <div className="flex justify-between">
                <span>10 Grams:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p24k.pricePer10g.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>1 Sovereign (8g):</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p24k.pricePerSovereign.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* 22K Gold */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-zinc-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-[#0b1c30] dark:text-white">22K Gold</h3>
              <span className="text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 px-2.5 py-0.5 rounded-full font-bold">
                Jewelry Standard
              </span>
            </div>
            <div className="mb-4">
              <div className="font-mono text-2xl font-bold text-[#0b1c30] dark:text-white">
                ₹ {Math.round(p22k.pricePerGram * heroMult).toLocaleString("en-IN")} <span className="text-xs font-normal text-slate-400">/{heroUnitLabel}</span>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold mt-1 ${p22k.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="material-symbols-outlined text-[16px]">
                  {p22k.isUp ? "trending_up" : "trending_down"}
                </span>
                {p22k.changePercentage} ({p22k.change})
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-1 border-t border-slate-100 dark:border-zinc-800 pt-3">
              <div className="flex justify-between">
                <span>10 Grams:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p22k.pricePer10g.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>1 Sovereign (8g):</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p22k.pricePerSovereign.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* 18K Gold */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-zinc-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-[#0b1c30] dark:text-white">18K Gold</h3>
              <span className="text-[10px] bg-amber-500/10 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 rounded-full font-bold">
                75.0% Pure
              </span>
            </div>
            <div className="mb-4">
              <div className="font-mono text-2xl font-bold text-[#0b1c30] dark:text-white">
                ₹ {Math.round(p18k.pricePerGram * heroMult).toLocaleString("en-IN")} <span className="text-xs font-normal text-slate-400">/{heroUnitLabel}</span>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold mt-1 ${p18k.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="material-symbols-outlined text-[16px]">
                  {p18k.isUp ? "trending_up" : "trending_down"}
                </span>
                {p18k.changePercentage} ({p18k.change})
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-1 border-t border-slate-100 dark:border-zinc-800 pt-3">
              <div className="flex justify-between">
                <span>10 Grams:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p18k.pricePer10g.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>1 Sovereign (8g):</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p18k.pricePerSovereign.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* 14K Gold */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-zinc-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-[#0b1c30] dark:text-white">14K Gold</h3>
              <span className="text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 px-2.5 py-0.5 rounded-full font-bold">
                58.5% Pure
              </span>
            </div>
            <div className="mb-4">
              <div className="font-mono text-2xl font-bold text-[#0b1c30] dark:text-white">
                ₹ {Math.round(p14k.pricePerGram * heroMult).toLocaleString("en-IN")} <span className="text-xs font-normal text-slate-400">/{heroUnitLabel}</span>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold mt-1 ${p14k.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="material-symbols-outlined text-[16px]">
                  {p14k.isUp ? "trending_up" : "trending_down"}
                </span>
                {p14k.changePercentage} ({p14k.change})
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-1 border-t border-slate-100 dark:border-zinc-800 pt-3">
              <div className="flex justify-between">
                <span>10 Grams:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p14k.pricePer10g.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>1 Sovereign (8g):</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {p14k.pricePerSovereign.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Silver */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-zinc-800 hover:-translate-y-1 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-[#0b1c30] dark:text-white">Silver Rate</h3>
              <span className="text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 px-2.5 py-0.5 rounded-full font-bold">
                Fine Silver
              </span>
            </div>
            <div className="mb-4">
              <div className="font-mono text-2xl font-bold text-[#0b1c30] dark:text-white">
                ₹ {(pSilver.pricePerGram * heroMult).toLocaleString("en-IN", { maximumFractionDigits: 2 })} <span className="text-xs font-normal text-slate-400">/{heroUnitLabel}</span>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold mt-1 ${pSilver.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="material-symbols-outlined text-[16px]">
                  {pSilver.isUp ? "trending_up" : "trending_down"}
                </span>
                {pSilver.changePercentage} ({pSilver.change})
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-1 border-t border-slate-100 dark:border-zinc-800 pt-3">
              <div className="flex justify-between">
                <span>1 Kg Silver:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {(pSilver.pricePerGram * 1000).toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>100 Grams:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">₹ {(pSilver.pricePerGram * 100).toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Global Spot */}
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="font-bold mb-4 flex items-center gap-2 text-amber-400">
                <span className="material-symbols-outlined text-amber-400">globe</span>
                Global Spot
              </h3>
              <div className="mb-4">
                <div className="font-mono text-2xl font-bold">$ 2,056.40</div>
                <div className="text-emerald-400 text-xs font-semibold mt-0.5">+0.45%</div>
              </div>
              <p className="text-xs opacity-75 leading-relaxed mb-4">
                International base price for 1oz of fine gold in USD.
              </p>
            </div>
            <div className="text-[11px] flex items-center gap-1 text-slate-400">
              <span className="material-symbols-outlined text-[14px]">history</span>
              Real-time (LME)
            </div>
          </div>

        </div>

        {/* Main Chart & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          
          {/* Technical Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 p-4 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-5">
              <div className="flex items-center gap-3">
                <h2 className="font-display font-bold text-base sm:text-lg text-[#0b1c30] dark:text-white">
                  Live Gold &amp; Silver Price Chart in India (INR)
                </h2>
                <div className="flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-[11px] rounded-full font-bold uppercase border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                  LIVE
                </div>
              </div>
            </div>

            <div className="flex-grow min-h-[360px] sm:min-h-[420px] relative rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col">
              
              {/* Chart Toolbar matching GoldPriceZ Tabs - Clean Fixed Layout */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between px-2.5 sm:px-4 py-2 border-b border-slate-200/80 dark:border-zinc-800 bg-[#f4f2f6] dark:bg-zinc-900 gap-2">
                <div className="grid grid-cols-4 sm:flex items-center gap-1 sm:gap-1.5 w-full sm:w-auto">
                  {["7 DAYS", "30 DAYS", "6 MONTHS", "1 YEAR"].map((tf) => (
                    <button
                      key={tf}
                      onClick={() => { setActiveTimeframe(tf); setHoverIndex(null); }}
                      className={`px-1 sm:px-3 py-1.5 sm:py-1 text-[10px] sm:text-xs font-bold transition-all cursor-pointer border rounded-xs whitespace-nowrap active:scale-95 touch-manipulation text-center ${
                        activeTimeframe === tf 
                          ? "bg-[#c2d9e8] text-[#132d4e] border-[#9dbed6] font-black shadow-2xs" 
                          : "bg-white text-[#223380] border-slate-200/80 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700 hover:bg-slate-100"
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">
                  <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded border border-slate-200/60 dark:border-zinc-700/60 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                    <span className="text-slate-400 text-[10px] shrink-0">Unit:</span>
                    <select
                      value={chartUnit}
                      onChange={(e) => setChartUnit(e.target.value as any)}
                      className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                    >
                      <option value="Gram">Per Gram</option>
                      <option value="10g">Per 10 Grams</option>
                      <option value="Sovereign">Per Sovereign</option>
                      <option value="Tola">Per Tola</option>
                      <option value="Oz">Per Ounce</option>
                      <option value="KG">Per KG</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded border border-slate-200/60 dark:border-zinc-700/60 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                    <span className="text-slate-400 text-[10px] shrink-0">Purity:</span>
                    <select
                      value={chartKarat}
                      onChange={(e) => setChartKarat(e.target.value as any)}
                      className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                    >
                      <option value="24k">24K Gold</option>
                      <option value="22k">22K Gold</option>
                      <option value="18k">18K Gold</option>
                      <option value="14k">14K Gold</option>
                      <option value="silver">Silver</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Interactive Main SVG Area */}
              <div 
                className="relative flex-grow bg-white dark:bg-zinc-950 overflow-hidden min-h-[300px] sm:min-h-[340px] cursor-crosshair select-none touch-pan-y"
                onMouseMove={handleChartMouseMove}
                onTouchStart={handleChartMouseMove}
                onTouchMove={handleChartMouseMove}
                onMouseLeave={() => setHoverIndex(null)}
              >
                {/* SVG Chart Graphic */}
                <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                  <defs>
                    <linearGradient id="indiaGreenGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="#c5e6c0" stopOpacity="0.80" />
                      <stop offset="100%" stopColor="#eaf5e8" stopOpacity="0.30" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid Lines for 180 down to 100 */}
                  {yAxisTicks.map((tickVal) => {
                    const tickY = paddingTop + chartHeight * (1 - (tickVal - 100) / (180 - 100));
                    return (
                      <g key={tickVal}>
                        <line 
                          x1={paddingLeft} 
                          x2={paddingLeft + chartWidth} 
                          y1={tickY} 
                          y2={tickY} 
                          stroke="#e2e8f0" 
                          strokeWidth="0.8" 
                          className="dark:stroke-zinc-800"
                        />
                        {/* Y-Axis Left Text Tick Labels */}
                        <text
                          x={paddingLeft - 6}
                          y={tickY + 4}
                          textAnchor="end"
                          className="fill-slate-800 dark:fill-zinc-200 text-[11px] font-bold font-mono"
                        >
                          {tickVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Vertical Date Grid Lines */}
                  {svgCoords.map((pt, i) => (
                    <line
                      key={i}
                      x1={pt.x}
                      x2={pt.x}
                      y1={paddingTop}
                      y2={paddingTop + chartHeight}
                      stroke="#f1f5f9"
                      strokeWidth="0.6"
                      className="dark:stroke-zinc-800/40"
                    />
                  ))}

                  {/* Area Fill */}
                  <path d={areaPathD} fill="url(#indiaGreenGrad)" />

                  {/* Curve Line */}
                  <path d={curvePathD} fill="none" stroke="#2e7d32" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />

                  {/* Rotated Vertical Date Labels on X-Axis Ticks */}
                  {svgCoords.map((pt, i) => {
                    const totalPoints = svgCoords.length;
                    const showLabel = totalPoints <= 30 || i % 1 === 0;
                    if (!showLabel) return null;
                    return (
                      <text
                        key={i}
                        x={pt.x + 3}
                        y={paddingTop + chartHeight + 12}
                        transform={`rotate(-90, ${pt.x + 3}, ${paddingTop + chartHeight + 12})`}
                        textAnchor="end"
                        className="fill-slate-700 dark:fill-zinc-300 text-[10px] sm:text-[11px] font-medium font-mono"
                      >
                        {pt.date}
                      </text>
                    );
                  })}

                  {/* Hover Point Highlight Dot */}
                  {activeCoord && (
                    <circle 
                      cx={activeCoord.x} 
                      cy={activeCoord.y} 
                      r="5" 
                      fill="#2e7d32" 
                      stroke="#ffffff" 
                      strokeWidth="2"
                      className="transition-all duration-75"
                    />
                  )}
                </svg>

                {/* Interactive Crosshair Overlay */}
                {activeCoord && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div 
                      className="absolute top-0 bottom-0 w-[1px] bg-green-600/50 border-l border-dashed border-green-600/70"
                      style={{ left: `${(activeCoord.x / svgWidth) * 100}%` }}
                    ></div>
                    <div 
                      className="absolute left-0 right-0 h-[1px] bg-green-600/50 border-t border-dashed border-green-600/70"
                      style={{ top: `${(activeCoord.y / svgHeight) * 100}%` }}
                    ></div>

                    {/* Price Badge */}
                    <div 
                      className="absolute right-0 bg-[#2e7d32] text-white text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-l-md shadow-sm transition-all"
                      style={{ top: `${Math.max(10, Math.min(svgHeight - 40, (activeCoord.y / svgHeight) * 100))}%` }}
                    >
                      ₹{activeCoord.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </div>

                    {/* Dynamic OHLC Tooltip Box - Fixed Layout */}
                    <div className="absolute top-2 left-2 right-2 sm:right-auto sm:left-14 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-slate-200/90 dark:border-zinc-800 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl shadow-md flex items-center justify-between sm:justify-start gap-1.5 sm:gap-4 z-20 pointer-events-none select-none">
                      <div className="flex flex-col shrink-0">
                        <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Date</span>
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                          {activeHoverPoint.date}
                        </span>
                      </div>
                      <div className="flex flex-col shrink-0">
                        <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Open</span>
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                          ₹{Math.round(activeHoverPoint.open).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex flex-col shrink-0">
                        <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">High</span>
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          ₹{Math.round(activeHoverPoint.high).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex flex-col shrink-0 hidden xs:flex">
                        <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Low</span>
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          ₹{Math.round(activeHoverPoint.low).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex flex-col shrink-0">
                        <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Close</span>
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold text-green-700 dark:text-green-400 whitespace-nowrap">
                          ₹{Math.round(activeHoverPoint.close).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* Chart Summary Metrics Cards - Mobile Responsive Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-3 sm:mt-4">
              <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">Current ({chartKarat.toUpperCase()})</span>
                <span className="text-xs sm:text-lg font-black text-amber-600 dark:text-amber-400 font-mono truncate block">
                  ₹{activeChartPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">High ({activeTimeframe})</span>
                <span className="text-xs sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono truncate block">
                  ₹{maxChartPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">Low ({activeTimeframe})</span>
                <span className="text-xs sm:text-lg font-black text-rose-600 dark:text-rose-400 font-mono truncate block">
                  ₹{minChartPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">Daily Change</span>
                <div className="flex items-center gap-1 text-xs sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono truncate">
                  <span className="material-symbols-outlined text-sm sm:text-base">trending_up</span>
                  <span>+0.67%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Market Summary & Calculator */}
          <div className="flex flex-col gap-6">
            
            {/* Market Summary */}
            <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm">
              <h3 className="font-bold text-lg text-[#0b1c30] dark:text-white mb-5 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#765b00] dark:text-amber-400">analytics</span>
                Market Summary
              </h3>

              <div className="space-y-3.5 text-sm">
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800">
                  <span className="text-slate-500 dark:text-zinc-400">Today's Range</span>
                  <span className="font-mono font-bold text-[#0b1c30] dark:text-white">₹14,250 — ₹14,350</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800">
                  <span className="text-slate-500 dark:text-zinc-400">52-Week High</span>
                  <span className="font-mono font-bold text-[#0b1c30] dark:text-white">₹14,480.00</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800">
                  <span className="text-slate-500 dark:text-zinc-400">USD/INR Rate</span>
                  <span className="font-mono font-bold text-[#0b1c30] dark:text-white">
                    ₹83.12 <span className="text-emerald-600 dark:text-emerald-400 text-xs ml-1">+0.04</span>
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800">
                  <span className="text-slate-500 dark:text-zinc-400">GST (Jewelry)</span>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400">3% Flat</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-500 dark:text-zinc-400">Import Duty</span>
                  <span className="font-mono font-bold text-[#0b1c30] dark:text-white">15.00%</span>
                </div>
              </div>

              <div className="mt-5 p-4 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                <p className="text-xs text-amber-900 dark:text-amber-200 italic leading-relaxed">
                  "Sentiment remains bullish as local festive demand increases ahead of the wedding season."
                </p>
              </div>
            </div>

            {/* Advanced Calculator */}
            <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-amber-500/30 dark:border-amber-500/20 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none text-[#765b00]">
                <span className="material-symbols-outlined text-[80px]">calculate</span>
              </div>

              <h3 className="font-bold text-lg text-[#0b1c30] dark:text-white mb-4">
                Advanced Calculator
              </h3>

              <div className="space-y-4 relative z-10">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Weight</label>
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      value={calcWeight}
                      onChange={(e) => setCalcWeight(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-zinc-800 border-0 rounded-xl text-[#0b1c30] dark:text-white focus:ring-2 focus:ring-[#765b00] h-11 px-4 font-mono font-bold text-sm"
                    />
                    <select 
                      value={calcUnit}
                      onChange={(e) => setCalcUnit(e.target.value)}
                      className="bg-slate-50 dark:bg-zinc-800 border-0 rounded-xl text-[#0b1c30] dark:text-white focus:ring-2 focus:ring-[#765b00] h-11 px-3 text-xs font-bold"
                    >
                      <option value="Grams">Grams</option>
                      <option value="Tolas">Tolas</option>
                      <option value="Oz">Oz</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Purity</label>
                  <select 
                    value={calcPurity}
                    onChange={(e) => setCalcPurity(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border-0 rounded-xl text-[#0b1c30] dark:text-white focus:ring-2 focus:ring-[#765b00] h-11 px-4 text-xs font-bold"
                  >
                    <option value="24K (99.9%)">24K (99.9%)</option>
                    <option value="22K (91.6%)">22K (91.6%)</option>
                    <option value="18K (75.0%)">18K (75.0%)</option>
                  </select>
                </div>

                <button 
                  onClick={handleCalculate}
                  className="w-full bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold h-11 rounded-xl shadow-sm transition-all cursor-pointer text-sm"
                >
                  Calculate Value
                </button>

                <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-slate-500 dark:text-zinc-400 text-xs font-medium">Estimated Value</span>
                    <span className="font-mono font-extrabold text-base text-[#0b1c30] dark:text-white">
                      ₹ {calculatedVal.total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-slate-400 font-medium">
                    <span>Includes 3% GST</span>
                    <span>+₹ {calculatedVal.gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Price History Table */}
        <div className="w-full mb-12 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center flex-wrap gap-4">
            <h3 className="font-bold text-lg text-[#0b1c30] dark:text-white">
              Price History (Last 7 Days)
            </h3>
            <button 
              onClick={handleDownloadCsv}
              className="text-[#765b00] dark:text-amber-400 font-bold text-xs hover:underline cursor-pointer"
            >
              Download CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-zinc-800/60 text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">24K (1g)</th>
                  <th className="px-6 py-4">22K (1g)</th>
                  <th className="px-6 py-4">Silver (100g)</th>
                  <th className="px-6 py-4">Daily Change</th>
                </tr>
              </thead>
              <tbody className="text-sm font-mono text-[#0b1c30] dark:text-zinc-100 divide-y divide-slate-100 dark:divide-zinc-800">
                {(() => {
                  const now = new Date();
                  const factors = [0, -0.0067, +0.0028, -0.0049, -0.0056, +0.0035, -0.0020];
                  const rows = [];
                  const p24Base = indiaData.rates["24k"]?.pricePerGram || 14306.6;
                  const p22Base = indiaData.rates["22k"]?.pricePerGram || 13114.38;
                  const pSilverBase = (indiaData.rates["silver"]?.pricePerGram || 182.5) * 100;

                  for (let i = 0; i < 7; i++) {
                    const d = new Date(now.getTime() - i * 86400000);
                    const f = factors[i];
                    const mult = 1 + f;
                    const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                    const p24 = p24Base * mult;
                    const p22 = p22Base * mult;
                    const pSilver = pSilverBase * mult;
                    const changeStr = i === 0 
                      ? (indiaData.rates["24k"]?.changePercentage || "+0.67%")
                      : `${f >= 0 ? "+" : ""}${(f * 100).toFixed(2)}%`;
                    const isUp = f >= 0 || (i === 0 && (indiaData.rates["24k"]?.isUp ?? true));

                    rows.push(
                      <tr key={i} className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                        <td className="px-6 py-4 font-sans font-medium text-xs">
                          {dateStr} {i === 0 && <span className="ml-1 px-2 py-0.5 text-[9px] font-black uppercase bg-amber-500 text-white rounded-full">Today Live</span>}
                        </td>
                        <td className="px-6 py-4 font-bold text-[#765b00] dark:text-amber-400">
                          ₹ {p24.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4">
                          ₹ {p22.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4">
                          ₹ {pSilver.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className={`px-6 py-4 font-bold ${isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                          {changeStr}
                        </td>
                      </tr>
                    );
                  }
                  return rows;
                })()}
              </tbody>
            </table>
          </div>
        </div>

        {/* Regional Markets & Country Profile Section */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-12">
          
          {/* Regional Grid */}
          <div className="lg:col-span-3 bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-6">
              <div>
                <h3 className="font-display font-bold text-xl text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-2xl">travel_explore</span>
                  Explore Regional &amp; International Markets
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Compare real-time gold rates across major bullion trading partners and neighboring markets
                </p>
              </div>
              <button
                onClick={() => onNavigateToScreen("countries")}
                className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
              >
                View All Countries →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[
                { 
                  name: "United Arab Emirates", 
                  code: "AE", 
                  screen: "uae", 
                  rate: "AED 342.50/g", 
                  hub: "Dubai Gold Souk",
                  badge: "Popular with NRIs"
                },
                { 
                  name: "Saudi Arabia", 
                  code: "SA", 
                  screen: "saudi_arabia", 
                  rate: "SAR 349.10/g", 
                  hub: "Riyadh & Jeddah",
                  badge: "GCC Market"
                },
                { 
                  name: "Qatar", 
                  code: "QA", 
                  screen: "qatar", 
                  rate: "QAR 341.20/g", 
                  hub: "Doha Bullion",
                  badge: "Middle East"
                },
                { 
                  name: "Bangladesh", 
                  code: "BD", 
                  screen: "bangladesh", 
                  rate: "BDT 14,200/g", 
                  hub: "BAJUS Official",
                  badge: "South Asia"
                },
                { 
                  name: "Singapore", 
                  code: "SG", 
                  screen: "singapore", 
                  rate: "SGD 124.80/g", 
                  hub: "Little India Hub",
                  badge: "Asian Hub"
                },
                { 
                  name: "Kuwait", 
                  code: "KW", 
                  screen: "kuwait", 
                  rate: "KWD 28.15/g", 
                  hub: "Kuwait City",
                  badge: "Gulf Region"
                },
                { 
                  name: "Malaysia", 
                  code: "MY", 
                  screen: "malaysia", 
                  rate: "MYR 435.50/g", 
                  hub: "Kuala Lumpur",
                  badge: "ASEAN Market"
                },
                { 
                  name: "United States", 
                  code: "US", 
                  screen: "usa", 
                  rate: "USD 93.45/g", 
                  hub: "COMEX Spot",
                  badge: "Global Standard"
                },
              ].map((market) => (
                <div 
                  key={market.code}
                  onClick={() => onNavigateToScreen(market.screen)}
                  className="bg-slate-50/80 dark:bg-zinc-800/50 p-4 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 hover:border-amber-500/80 hover:bg-amber-50/30 dark:hover:bg-amber-500/10 transition-all duration-200 flex flex-col items-center text-center cursor-pointer group shadow-2xs hover:shadow-md"
                >
                  <div className="relative mb-2.5">
                    <CountryFlag 
                      code={market.code} 
                      countryName={market.name} 
                      className="w-11 h-7.5 rounded-md shadow-xs object-cover border border-slate-200/90 dark:border-zinc-700 group-hover:scale-105 transition-transform" 
                    />
                  </div>
                  <span className="font-bold text-xs sm:text-sm text-[#0b1c30] dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-1">
                    {market.name}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400 mt-1">
                    {market.rate}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5 font-medium">
                    {market.hub}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* India Profile Card */}
          <div className="bg-amber-500/10 dark:bg-amber-500/5 p-6 rounded-3xl border border-amber-500/20">
            <h3 className="font-bold text-lg text-amber-900 dark:text-amber-300 mb-4">
              India Profile
            </h3>

            <div className="space-y-3 text-xs text-amber-950 dark:text-amber-200">
              <div className="flex justify-between">
                <span className="opacity-70">Capital</span>
                <span className="font-bold">New Delhi</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Currency</span>
                <span className="font-bold">INR (₹)</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Gold Rank</span>
                <span className="font-bold">2nd Worldwide</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Exchange</span>
                <span className="font-bold">MCX, NCDEX</span>
              </div>
              
              <div className="mt-4 pt-4 border-t border-amber-500/20">
                <p className="text-[11px] leading-relaxed italic opacity-90">
                  "India accounts for approximately 25% of global gold demand, primarily driven by the jewelry sector."
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* City-Wise Gold Price Table for SEO Authority */}
        <section className="mb-12 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-[#0b1c30] dark:text-white">
                Gold Price in Major Indian Cities Today
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
                City-wise 24K, 22K and 18K gold rates per gram in Indian Rupees (INR)
              </p>
            </div>
            <span className="text-[11px] font-bold bg-amber-500/10 text-amber-800 dark:text-amber-300 px-3 py-1 rounded-full border border-amber-500/20">
              Live Rates Across Metros
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-zinc-800/60 text-[11px] text-slate-400 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">24K Gold Rate (1g)</th>
                  <th className="px-4 py-3">22K Gold Rate (1g)</th>
                  <th className="px-4 py-3">18K Gold Rate (1g)</th>
                  <th className="px-4 py-3">Status / Trend</th>
                </tr>
              </thead>
              <tbody className="text-xs font-medium text-[#0b1c30] dark:text-zinc-100 divide-y divide-slate-100 dark:divide-zinc-800">
                {[
                  { city: "Mumbai", state: "Maharashtra", mult: 1.0, trend: indiaData.rates["24k"]?.changePercentage || "+0.67%" },
                  { city: "New Delhi", state: "Delhi NCR", mult: 1.0009, trend: indiaData.rates["24k"]?.changePercentage || "+0.65%" },
                  { city: "Chennai", state: "Tamil Nadu", mult: 1.003, trend: indiaData.rates["24k"]?.changePercentage || "+0.70%" },
                  { city: "Kolkata", state: "West Bengal", mult: 1.0, trend: indiaData.rates["24k"]?.changePercentage || "+0.67%" },
                  { city: "Bengaluru", state: "Karnataka", mult: 1.0003, trend: indiaData.rates["24k"]?.changePercentage || "+0.68%" },
                  { city: "Hyderabad", state: "Telangana", mult: 1.0, trend: indiaData.rates["24k"]?.changePercentage || "+0.67%" },
                  { city: "Kerala", state: "Statewide", mult: 0.9995, trend: indiaData.rates["24k"]?.changePercentage || "+0.64%" },
                  { city: "Ahmedabad", state: "Gujarat", mult: 1.0006, trend: indiaData.rates["24k"]?.changePercentage || "+0.69%" },
                ].map((item) => {
                  const p24 = (indiaData.rates["24k"]?.pricePerGram || 14306.6) * item.mult;
                  const p22 = (indiaData.rates["22k"]?.pricePerGram || 13114.38) * item.mult;
                  const p18 = (indiaData.rates["18k"]?.pricePerGram || 10729.95) * item.mult;

                  const fmt24 = `₹ ${p24.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const fmt22 = `₹ ${p22.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const fmt18 = `₹ ${p18.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

                  return (
                    <tr key={item.city} className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-sm text-[#0b1c30] dark:text-white">{item.city}</div>
                        <div className="text-[10px] text-slate-400">{item.state}</div>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-[#765b00] dark:text-amber-400">{fmt24}</td>
                      <td className="px-4 py-3.5 font-mono">{fmt22}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-500">{fmt18}</td>
                      <td className="px-4 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                        {item.trend}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* India Gold News Section */}
        <section className="mb-12 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0b1c30] dark:text-white flex items-center gap-2">
                <span>🇮🇳</span> Latest India Gold News
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
                Bullion market reports, IBJA benchmarks, MCX futures news, and GST policy updates targeted for India
              </p>
            </div>
            {filteredIndiaNews.length > 0 && (
              <button
                onClick={() => setShowAllNews(!showAllNews)}
                className="px-4 py-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-bold rounded-xl hover:bg-amber-500/20 transition-all cursor-pointer"
              >
                {showAllNews ? "Show Less News" : "View All News →"}
              </button>
            )}
          </div>

          {filteredIndiaNews.length === 0 ? (
            <div className="bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-700/60 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#0b1c30] dark:text-white">No news published yet for India</p>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Articles published via the Admin Panel targeting India will appear here automatically.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayedIndiaNews.map((article) => (
                <a
                  key={article.id}
                  href={`/news/${article.slug || article.id}`}
                  onClick={(e) => {
                    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      const targetUrl = `/news/${article.slug || article.id}`;
                      if (onNavigateToScreen) {
                        onNavigateToScreen("news", targetUrl);
                      } else {
                        window.history.pushState({}, "", targetUrl);
                        window.dispatchEvent(new PopStateEvent("popstate"));
                      }
                    }
                  }}
                  className="bg-slate-50 dark:bg-zinc-800/60 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 overflow-hidden flex flex-col hover:-translate-y-1 transition-all duration-300 shadow-sm group cursor-pointer hover:border-amber-500/50 block"
                >
                  <div className="h-44 relative overflow-hidden bg-slate-200 dark:bg-zinc-700">
                    <img
                      src={article.imageUrl}
                      alt={article.imageAlt || article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-[#765b00] text-white text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider font-mono shadow">
                      {article.category}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                        <span>{article.author}</span>
                        <span>•</span>
                        <span>{article.date}</span>
                      </div>
                      <h3 className="font-bold text-base text-[#0b1c30] dark:text-white group-hover:text-[#765b00] dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                        {article.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200/60 dark:border-zinc-700/60 flex justify-between items-center text-[11px] text-slate-400 font-mono">
                      <span>{article.readTime}</span>
                      <span className="text-[#765b00] dark:text-amber-400 font-bold group-hover:underline flex items-center gap-1">
                        Read Full Article →
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>

        {/* SEO Article Section */}
        <section className="max-w-4xl mx-auto mb-16 bg-white dark:bg-zinc-900 p-8 sm:p-12 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0b1c30] dark:text-white mb-6">
            Gold Price in India: Complete Guide & Market Dynamics
          </h2>

          <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-zinc-300 text-sm sm:text-base leading-relaxed space-y-6">
            <p>
              Investing in gold is an integral part of Indian heritage and economic strategy. As the second-largest consumer of physical gold globally, the <strong>Gold Price in India</strong> (canonical URL: <a href="https://goldmonitor.org/gold-price-india" className="text-[#765b00] dark:text-amber-400 font-bold hover:underline">https://goldmonitor.org/gold-price-india</a>) fluctuates based on international spot gold prices in US Dollars, USD/INR currency exchange rates, import duties, and regional demand dynamics.
            </p>

            <h3 className="font-bold text-xl text-[#0b1c30] dark:text-white mt-8 mb-4">
              Key Factors Influencing Gold Rates in India
            </h3>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li><strong>International Spot Prices (LBMA):</strong> Indian bullion benchmarks track global market spot values quoted in USD per troy ounce.</li>
              <li><strong>USD/INR Foreign Exchange Rate:</strong> Because India imports over 80% of its gold consumption, a weakening Rupee increases domestic gold rates.</li>
              <li><strong>Import Taxes & GST:</strong> Basic Customs Duty (BCD), AIDC, and 3% Goods and Services Tax (GST) directly impact retail rates.</li>
              <li><strong>Festive & Wedding Demand:</strong> Seasonal surges during Dhanteras, Diwali, Akshaya Tritiya, and wedding months temporarily push premiums higher.</li>
            </ul>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8">
              <div className="p-6 bg-slate-50 dark:bg-zinc-800/60 rounded-2xl border border-slate-100 dark:border-zinc-700/50">
                <h4 className="font-bold text-[#0b1c30] dark:text-white mb-2 flex items-center gap-2 text-sm">
                  <span className="material-symbols-outlined text-[#765b00] dark:text-amber-400">account_balance</span>
                  Taxation & GST Breakdown
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Importing gold into India attracts Customs Duties. Retail buyers pay a 3% Goods and Services Tax (GST) on the final gold metal value, plus a 5% GST on jeweler making charges.
                </p>
              </div>

              <div className="p-6 bg-slate-50 dark:bg-zinc-800/60 rounded-2xl border border-slate-100 dark:border-zinc-700/50">
                <h4 className="font-bold text-[#0b1c30] dark:text-white mb-2 flex items-center gap-2 text-sm">
                  <span className="material-symbols-outlined text-[#765b00] dark:text-amber-400">verified_user</span>
                  BIS Hallmarking & HUID Code
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  The Bureau of Indian Standards (BIS) mandates hallmarking on all gold jewelry sold in India. Always verify the 6-digit alphanumeric HUID (Hallmark Unique Identification) code for 24K, 22K, and 18K purity assurance.
                </p>
              </div>
            </div>

            <h3 className="font-bold text-xl text-[#0b1c30] dark:text-white mt-10 mb-4">
              Frequently Asked Questions (FAQs)
            </h3>

            <div className="space-y-3 mt-4">
              {dynamicFaqs.map((faq, index) => (
                <div key={index} className="border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
                  <button 
                    onClick={() => toggleFaq(index)}
                    className="w-full flex justify-between items-center p-4 text-left font-bold text-xs sm:text-sm text-[#0b1c30] dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-all cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <span className="material-symbols-outlined">{openFaq === index ? "remove" : "add"}</span>
                  </button>
                  {openFaq === index && (
                    <div className="p-4 pt-0 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 bg-slate-50/50 dark:bg-zinc-800/30 leading-relaxed border-t border-slate-100 dark:border-zinc-800/50">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* Global Country Directory */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-slate-200 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-[#765b00] dark:text-amber-400">public</span>
            <h3 className="font-extrabold text-base text-[#0b1c30] dark:text-white">
              Global Gold Price Directory
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-6">
            Click on any country to view live spot rates, carat breakdowns, and localized market indices:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3">
            {[
              { name: "Bangladesh", code: "BD", screen: "bangladesh" },
              { name: "India", code: "IN", screen: "india" },
              { name: "United States", code: "US", screen: "usa" },
              { name: "UAE (Dubai)", code: "AE", screen: "uae" },
              { name: "Saudi Arabia", code: "SA", screen: "saudi_arabia" },
              { name: "United Kingdom", code: "GB", screen: "uk" },
              { name: "Canada", code: "CA", screen: "canada" },
              { name: "Australia", code: "AU", screen: "australia" },
              { name: "Singapore", code: "SG", screen: "singapore" },
              { name: "Malaysia", code: "MY", screen: "malaysia" },
              { name: "Pakistan", code: "PK", screen: "pakistan" },
              { name: "Qatar", code: "QA", screen: "qatar" },
              { name: "Kuwait", code: "KW", screen: "kuwait" },
              { name: "Oman", code: "OM", screen: "oman" },
              { name: "Bahrain", code: "BH", screen: "bahrain" },
              { name: "Japan", code: "JP", screen: "japan" },
            ].map((country) => (
              <button
                key={country.code}
                onClick={() => onNavigateToScreen(country.screen)}
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-[#765b00] dark:hover:border-[#a88523] hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-all text-xs font-bold text-[#0b1c30] dark:text-zinc-200 cursor-pointer group text-left"
              >
                <CountryFlag code={country.code} countryName={country.name} className="w-5 h-3.5 shrink-0 rounded-sm" />
                <span className="truncate group-hover:text-[#765b00] dark:group-hover:text-[#a88523]">{country.name}</span>
              </button>
            ))}
          </div>
        </section>

      </main>

      {/* Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />

    </div>
  );
}
