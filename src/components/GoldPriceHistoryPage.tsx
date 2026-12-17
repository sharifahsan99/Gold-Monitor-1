import React, { useState, useEffect, useRef } from "react";
import { 
  ArrowUp, ArrowDown, Download, Globe, RefreshCw, 
  HelpCircle, ChevronDown, ChevronUp, Calendar, TrendingUp, 
  Check, Info, Layers, BarChart3, SlidersHorizontal, Table
} from "lucide-react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import CountryFlag from "./CountryFlag";
import Breadcrumb from "./Breadcrumb";
import { COUNTRY_SEO_CONFIGS, CountrySEOConfig } from "../data/countrySEOData";
import { 
  getStoredGlobalCountryRates, 
  fetchAndSyncGlobalCountryRates, 
  fetchGlobalCountryRatesFromApi,
  subscribeToGlobalCountryRates, 
  GlobalCountryRatesMap 
} from "../lib/goldPriceSync";
import {
  getStoredCountryHistoryLog,
  subscribeToCountryHistoryLog,
  getCountryGoldChartDataPoints,
  getCountry30DayHistoryRows,
  buildSmoothSvgPath,
  buildSmoothAreaPath,
  CountryHistoryLogMap,
} from "../lib/usChartHistory";

interface GoldPriceHistoryPageProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function GoldPriceHistoryPage({ onNavigateToScreen }: GoldPriceHistoryPageProps) {
  // Selected Country Code State (defaults to 'US' or user choice)
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>("US");

  // Global Sync Rates & Country History Log
  const [globalRatesMap, setGlobalRatesMap] = useState<GlobalCountryRatesMap>(() => getStoredGlobalCountryRates());
  const [countryHistoryLog, setCountryHistoryLog] = useState<CountryHistoryLogMap>(() => getStoredCountryHistoryLog());

  useEffect(() => {
    const fresh = fetchAndSyncGlobalCountryRates();
    setGlobalRatesMap(fresh);
    fetchGlobalCountryRatesFromApi()
      .then((apiRates) => {
        setGlobalRatesMap(apiRates);
        setCountryHistoryLog(getStoredCountryHistoryLog());
      })
      .catch(() => {});

    const unsubscribe = subscribeToGlobalCountryRates((updated) => {
      setGlobalRatesMap(updated);
    });
    const unsubscribeHistoryLog = subscribeToCountryHistoryLog((logMap) => {
      setCountryHistoryLog(logMap);
    });

    const hourlyInterval = setInterval(() => {
      fetchAndSyncGlobalCountryRates();
    }, 3600000);

    return () => {
      unsubscribe();
      unsubscribeHistoryLog();
      clearInterval(hourlyInterval);
    };
  }, []);

  const countryKeys = Object.keys(COUNTRY_SEO_CONFIGS);
  const currentConfig: CountrySEOConfig = COUNTRY_SEO_CONFIGS[selectedCountryCode] || COUNTRY_SEO_CONFIGS["US"];
  const syncedDetail = globalRatesMap[selectedCountryCode];
  const activeRates = syncedDetail ? syncedDetail.rates : currentConfig.rates;

  // Local Time & Date State in target country's timezone
  const [localTime, setLocalTime] = useState<string>("");
  const [currentDateStr, setCurrentDateStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      try {
        const tz = currentConfig.timeZone || "UTC";
        const now = new Date();
        const timeStr = now.toLocaleTimeString("en-US", {
          timeZone: tz,
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        setLocalTime(`${timeStr} ${currentConfig.timeZoneLabel || ""}`);

        const dateStr = now.toLocaleDateString("en-US", {
          timeZone: tz,
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        setCurrentDateStr(dateStr);
      } catch {
        const now = new Date();
        setLocalTime(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }));
        setCurrentDateStr(now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
      }
    };

    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, [currentConfig]);

  // Currency Formatter Helpers matching /us-gold-price
  const formatVal = (val: number, forceDecimals?: number) => {
    const decimals = forceDecimals !== undefined 
      ? forceDecimals 
      : (selectedCountryCode === "BD" ? 0 : (val >= 1000 ? (val % 1 === 0 ? 0 : 2) : 2));
    return val.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const displayPrice = (val: number, forceDecimals?: number) => {
    return `${currentConfig.currencySymbol}${formatVal(val, forceDecimals)}`;
  };

  // Chart Controls State matching /us-gold-price
  const [activeTimeframe, setActiveTimeframe] = useState<string>("30 DAYS"); // "7 DAYS", "30 DAYS", "6 MONTHS", "1 YEAR"
  const [chartKarat, setChartKarat] = useState<"24k" | "22k" | "21k" | "18k" | "silver">("24k");
  const [chartUnit, setChartUnit] = useState<"Gram" | "Oz" | "Tola" | "KG">("Gram");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Table display rows limit state (for 30-day table)
  const [visibleRowsCount, setVisibleRowsCount] = useState<number>(10);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const getHeroMult = (unit: string) => {
    if (unit === "Gram") return 1;
    if (unit === "Oz") return 31.1034768;
    if (unit === "Vori" || unit === "Tola") return 11.6638038;
    if (unit === "KG") return 1000;
    return 1;
  };

  const activeCardGramRate = (activeRates[chartKarat] !== undefined) 
    ? Number(activeRates[chartKarat]) 
    : Number(activeRates["24k"]);

  const activeChartCurrentPrice = activeCardGramRate * getHeroMult(chartUnit);

  // Generate unified smooth high-density chart data points for any selected country
  const getChartDataPoints = () => {
    return getCountryGoldChartDataPoints({
      countryCode: selectedCountryCode,
      timeframe: activeTimeframe,
      live24k: Number(activeRates["24k"]) || 119.64,
      activeGramRate: activeCardGramRate,
      unitMult: getHeroMult(chartUnit),
    });
  };

  void countryHistoryLog;
  const chartData = getChartDataPoints();
  const activeHoverPoint = hoverIndex !== null && chartData[hoverIndex] ? chartData[hoverIndex] : chartData[chartData.length - 1];

  const rawIndices = chartData.map((d) => d.rawIndex);
  const minRaw = Math.min(...rawIndices);
  const maxRaw = Math.max(...rawIndices);
  const rawSpan = Math.max(0.01, maxRaw - minRaw);
  const padSpan = Math.max(rawSpan * 0.04, maxRaw * 0.0015);
  const minYIndex = minRaw - padSpan;
  const maxYIndex = maxRaw + padSpan;

  const svgWidth = 700;
  const svgHeight = 270;
  const paddingLeft = 66;
  const paddingRight = 16;
  const paddingTop = 18;
  const paddingBottom = 34;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const yAxisTicks = [
    maxRaw,
    maxRaw - rawSpan * 0.25,
    maxRaw - rawSpan * 0.50,
    maxRaw - rawSpan * 0.75,
    minRaw,
  ];

  const svgCoords = chartData.map((d, i) => {
    const x = paddingLeft + (i / Math.max(1, chartData.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight * (1 - (d.rawIndex - minYIndex) / (maxYIndex - minYIndex));
    return { 
      x, 
      y, 
      price: d.close, 
      date: d.date, 
      shortDate: d.shortDate,
      fullDate: d.fullDate,
      rawIndex: d.rawIndex,
      showAxisLabel: d.showAxisLabel
    };
  });

  const curvePathD = buildSmoothSvgPath(svgCoords);
  const areaPathD = buildSmoothAreaPath(svgCoords, paddingTop + chartHeight);
  const activeCoord = hoverIndex !== null && svgCoords[hoverIndex] ? svgCoords[hoverIndex] : svgCoords[svgCoords.length - 1];

  const handleChartMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const idx = Math.round(pct * (chartData.length - 1));
    setHoverIndex(idx);
  };

  // Summary statistics for selected timeframe
  const pricesList = chartData.map(p => p.close);
  const highestPrice = Math.max(...pricesList);
  const lowestPrice = Math.min(...pricesList);
  const avgPrice = pricesList.reduce((a, b) => a + b, 0) / pricesList.length;
  const startPrice = chartData[0]?.close || activeChartCurrentPrice;
  const endPrice = chartData[chartData.length - 1]?.close || activeChartCurrentPrice;
  const timeframeChangePct = ((endPrice - startPrice) / startPrice) * 100;

  // Generate 30-Day Historical Table Data synced with persistent countryHistoryLog
  const get30DayHistoryRows = () => {
    const r24 = Number(activeRates["24k"]) || 119.64;
    const r22 = Number(activeRates["22k"]) || r24 * (22 / 24);
    const r21 = Number(activeRates["21k"]) || r24 * (21 / 24);
    const r18 = Number(activeRates["18k"]) || r24 * (18 / 24);
    const rSilv = Number(activeRates["silver"]) || 1.32;

    const rows = getCountry30DayHistoryRows(selectedCountryCode, r24, {
      "22k": r22,
      "21k": r21,
      "18k": r18,
      silver: rSilv,
    });

    return rows.map((row) => ({
      date: row.date,
      isToday: row.isToday,
      p24k: row.price24k,
      p22k: row.price22k,
      p21k: row.price21k,
      p18k: row.price18k,
      pSilver100: Number((row.priceSilver * 100).toFixed(2)),
      change: row.changePct,
      isUp: row.isUp,
    }));
  };

  const historyRows = get30DayHistoryRows();
  const displayedHistoryRows = historyRows.slice(0, visibleRowsCount);

  // CSV Download Handler
  const handleDownloadCsv = () => {
    const headers = [`Date`, `24K per gram (${currentConfig.currencyCode})`, `22K per gram (${currentConfig.currencyCode})`, `21K per gram (${currentConfig.currencyCode})`, `18K per gram (${currentConfig.currencyCode})`, `Silver 100g (${currentConfig.currencyCode})`, `Daily Change`].join(",");
    const csvLines = historyRows.map(row => 
      `"${row.date}",${row.p24k.toFixed(2)},${row.p22k.toFixed(2)},${row.p21k.toFixed(2)},${row.p18k.toFixed(2)},${row.pSilver100.toFixed(2)},"${row.change}"`
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...csvLines].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Gold_Price_History_${currentConfig.name.replace(/\s+/g, "_")}_30Days.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const historyFaqs = [
    {
      q: `How far back does Gold Monitor's historical gold price dataset go?`,
      a: `Gold Monitor tracks daily gold price history spanning from current live spot feeds back over multi-year records across major global markets including USA, Bangladesh (BAJUS), India (IBJA), UAE, Saudi Arabia, UK, Canada, and European bullion hubs.`
    },
    {
      q: `Why do historical gold rates differ between countries?`,
      a: `Gold price history varies internationally due to local currency exchange rate movements against the USD, regional import tariffs and duties, national tax policies (e.g., GST or VAT), and localized jeweler association benchmarks.`
    },
    {
      q: `What was the highest historical gold price recorded in ${currentConfig.name}?`,
      a: `In ${currentConfig.name}, gold rates reached historical peak levels driven by central bank purchases and global macroeconomic inflation, as reflected in our 30-day and multi-year historical trend charts.`
    },
    {
      q: `Can I download historical gold price data for research or analysis?`,
      a: `Yes! You can export the 30-day historical gold price table for ${currentConfig.name} or any selected country directly to a CSV spreadsheet using our 'Download 30-Day CSV' button.`
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70 dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 font-sans transition-colors">
      <HeaderNavbar activeScreen="history" onNavigateToScreen={onNavigateToScreen} />

      {/* Main Content with optimized compact mobile spacing */}
      <main className="flex-grow max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 lg:py-8 w-full space-y-3.5 sm:space-y-5 lg:space-y-6">
        
        {/* Breadcrumb Navigation: Home > Gold Price History */}
        <div className="py-0.5">
          <Breadcrumb
            onNavigateToScreen={onNavigateToScreen}
            items={[
              { label: "Home", screen: "prices" },
              { label: "Gold Price History", isCurrent: true }
            ]}
          />
        </div>

        {/* Page Header & Country Selector Hero Bar - Compact & Zero Wasted Space */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl lg:rounded-3xl p-3.5 sm:p-5 lg:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5">
          <div className="space-y-1 sm:space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/10 text-[#765b00] dark:text-amber-400 rounded-full text-[11px] font-bold border border-amber-500/20">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Historical Analytics &amp; Interactive Charts</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-[#0b1c30] dark:text-white tracking-tight leading-tight">
              {currentConfig.name} Gold Price chart &amp; History
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-normal">
              Analyze daily 30-day historical gold price tables, interactive multi-period trend charts, and karat breakdowns (24K, 22K, 21K, 18K &amp; Silver).
            </p>
          </div>

          {/* Compact Country Selector Toolbar */}
          <div className="bg-slate-50 dark:bg-zinc-800/60 p-2.5 sm:p-3 rounded-xl border border-slate-200/80 dark:border-zinc-700/80 space-y-2 shrink-0 w-full lg:w-auto lg:min-w-[300px]">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#765b00] dark:text-amber-400" />
                <span>Select Market:</span>
              </label>
              <span className="text-[10px] text-slate-400 dark:text-zinc-400 font-mono">
                {currentConfig.currencyCode} ({currentConfig.currencySymbol})
              </span>
            </div>

            <div className="relative">
              <select
                value={selectedCountryCode}
                onChange={(e) => setSelectedCountryCode(e.target.value)}
                className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-600 text-[#0b1c30] dark:text-white rounded-lg px-3 py-2 text-xs font-bold cursor-pointer focus:ring-2 focus:ring-[#765b00] focus:outline-none appearance-none pr-8 shadow-xs"
              >
                {countryKeys.map((code) => {
                  const cfg = COUNTRY_SEO_CONFIGS[code];
                  return (
                    <option key={code} value={code}>
                      {cfg.flag} {cfg.name} ({cfg.currencyCode})
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Live Gold & Silver Price Chart Card (Theme & Layout identical to /us-gold-price) */}
        <section className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1.5 sm:gap-2.5">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <CountryFlag code={currentConfig.code} className="w-5 h-3.5 rounded-xs shadow-2xs" />
              <h2 className="font-display font-bold text-sm sm:text-base md:text-lg text-[#0b1c30] dark:text-white leading-snug">
                Live Gold &amp; Silver Price Chart in {currentConfig.name} ({currentConfig.currencyCode})
              </h2>
              <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] sm:text-[10px] rounded-full font-bold uppercase border border-emerald-500/20 shrink-0">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                LIVE
              </div>
            </div>
            <div className="text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium">
              Updated: {currentDateStr} {localTime}
            </div>
          </div>

          <div className="relative rounded-lg sm:rounded-xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col">
            
            {/* Chart Toolbar matching GoldPriceZ Tabs - Mobile Friendly */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between px-2 sm:px-3 py-1.5 sm:py-2 border-b border-slate-200/80 dark:border-zinc-800 bg-[#f4f2f6] dark:bg-zinc-900 gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-0.5 px-0.5 sm:mx-0 sm:px-0 shrink-0">
                {["7 DAYS", "30 DAYS", "6 MONTHS", "1 YEAR"].map((tf) => (
                  <button
                    key={tf}
                    onClick={() => { setActiveTimeframe(tf); setHoverIndex(null); }}
                    className={`px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold transition-all cursor-pointer border rounded-xs whitespace-nowrap active:scale-95 touch-manipulation ${
                      activeTimeframe === tf 
                        ? "bg-[#c2d9e8] text-[#132d4e] border-[#9dbed6] font-black shadow-2xs" 
                        : "bg-white text-[#223380] border-slate-200/80 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700 hover:bg-slate-100"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
                <div className="flex-1 sm:flex-initial flex items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1 sm:py-1 rounded border border-slate-200/60 dark:border-zinc-700/60 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                  <span className="text-slate-400 text-[10px] shrink-0">Unit:</span>
                  <select
                    value={chartUnit}
                    onChange={(e) => setChartUnit(e.target.value as any)}
                    className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="Gram">Per Gram</option>
                    <option value="Oz">Per Oz</option>
                    <option value="Tola">Per Tola</option>
                    <option value="KG">Per KG</option>
                  </select>
                </div>

                <div className="flex-1 sm:flex-initial flex items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1 sm:py-1 rounded border border-slate-200/60 dark:border-zinc-700/60 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                  <span className="text-slate-400 text-[10px] shrink-0">Purity:</span>
                  <select
                    value={chartKarat}
                    onChange={(e) => setChartKarat(e.target.value as any)}
                    className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="24k">24K Gold</option>
                    <option value="22k">22K Gold</option>
                    <option value="21k">21K Gold</option>
                    <option value="18k">18K Gold</option>
                    <option value="silver">Silver</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Dedicated OHLC Status Strip - Placed ABOVE the chart, NEVER overlaps graph lines */}
            <div className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-slate-900 dark:bg-zinc-900 text-white border-b border-slate-800 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-x-2 sm:gap-x-4 gap-y-1 font-mono select-none">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Calendar className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span className="text-[11px] sm:text-xs">{activeHoverPoint.fullDate}</span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3.5 text-[10px] sm:text-xs font-medium">
                <span className="text-slate-300">O: <strong className="text-white font-semibold">{displayPrice(activeHoverPoint.open)}</strong></span>
                <span className="text-emerald-400">H: <strong className="text-white font-semibold">{displayPrice(activeHoverPoint.high)}</strong></span>
                <span className="text-rose-400">L: <strong className="text-white font-semibold">{displayPrice(activeHoverPoint.low)}</strong></span>
                <span className="text-amber-300 font-bold">C: <strong className="text-amber-300 font-bold">{displayPrice(activeHoverPoint.close)}</strong></span>
              </div>
            </div>

            {/* Interactive Main SVG Area */}
            <div 
              className="w-full h-[220px] xs:h-[240px] sm:h-[280px] relative select-none cursor-crosshair touch-pan-x"
              onMouseMove={handleChartMouseMove}
              onTouchStart={handleChartMouseMove}
              onTouchMove={handleChartMouseMove}
              onMouseLeave={() => setHoverIndex(null)}
            >
              <svg 
                viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
                className="w-full h-full block" 
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id={`historyGreenGrad-${selectedCountryCode}`} x1="0%" x2="0%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#c5e6c0" stopOpacity="0.80" />
                    <stop offset="100%" stopColor="#eaf5e8" stopOpacity="0.30" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines & Highly Legible Y-Axis Price Ticks */}
                {yAxisTicks.map((val, idx) => {
                  const y = paddingTop + chartHeight * (1 - (val - minYIndex) / (maxYIndex - minYIndex));
                  const displayPriceForTick = val;

                  return (
                    <g key={idx}>
                      <line 
                        x1={paddingLeft} 
                        y1={y} 
                        x2={svgWidth - paddingRight} 
                        y2={y} 
                        stroke="currentColor" 
                        className="text-slate-200/80 dark:text-zinc-800" 
                        strokeWidth="1" 
                      />
                      <text 
                        x={paddingLeft - 8} 
                        y={y + 4.5} 
                        textAnchor="end" 
                        fontSize="13"
                        fontWeight="700"
                        className="fill-slate-600 dark:fill-zinc-300 font-mono select-none"
                      >
                        {formatVal(displayPriceForTick, displayPriceForTick >= 1000 ? 0 : 2)}
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Grid Lines */}
                {svgCoords.filter(pt => pt.showAxisLabel).map((pt, i) => (
                  <line 
                    key={i} 
                    x1={pt.x} 
                    y1={paddingTop} 
                    x2={pt.x} 
                    y2={paddingTop + chartHeight} 
                    stroke="currentColor" 
                    className="text-slate-200/60 dark:text-zinc-800/80" 
                    strokeWidth="1" 
                    strokeDasharray="3 3" 
                  />
                ))}

                {/* Area Fill */}
                <path d={areaPathD} fill={`url(#historyGreenGrad-${selectedCountryCode})`} />

                {/* Curve Line */}
                <path d={curvePathD} fill="none" stroke="#2e7d32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

                {/* Bottom X-Axis Baseline */}
                <line 
                  x1={paddingLeft} 
                  y1={paddingTop + chartHeight} 
                  x2={svgWidth - paddingRight} 
                  y2={paddingTop + chartHeight} 
                  stroke="currentColor" 
                  className="text-slate-300 dark:text-zinc-700" 
                  strokeWidth="1" 
                />

                {/* Horizontal X-Axis Milestone Date Labels */}
                {svgCoords.filter(pt => pt.showAxisLabel).map((pt, i) => (
                  <g key={i}>
                    <line 
                      x1={pt.x} 
                      y1={paddingTop + chartHeight} 
                      x2={pt.x} 
                      y2={paddingTop + chartHeight + 4} 
                      stroke="currentColor" 
                      className="text-slate-400 dark:text-zinc-600" 
                      strokeWidth="1.5" 
                    />
                    <text 
                      x={pt.x} 
                      y={paddingTop + chartHeight + 20} 
                      textAnchor="middle" 
                      fontSize="13"
                      fontWeight="700"
                      className="fill-slate-600 dark:fill-zinc-300 font-sans select-none"
                    >
                      {pt.date}
                    </text>
                  </g>
                ))}

                {/* Hover Point Highlight Dot */}
                {activeCoord && (
                  <circle 
                    cx={activeCoord.x} 
                    cy={activeCoord.y} 
                    r="5.5" 
                    fill="#2e7d32" 
                    stroke="#ffffff" 
                    strokeWidth="2.5" 
                    className="shadow-sm filter drop-shadow" 
                  />
                )}
              </svg>

              {/* Crosshair Overlay */}
              {activeCoord && (
                <>
                  <div 
                    className="absolute top-0 bottom-0 pointer-events-none border-r border-dashed border-emerald-600/70 z-10"
                    style={{ left: `${(activeCoord.x / svgWidth) * 100}%` }}
                  />
                  <div 
                    className="absolute left-0 right-0 pointer-events-none border-b border-dashed border-emerald-600/70 z-10"
                    style={{ top: `${(activeCoord.y / svgHeight) * 100}%` }}
                  />
                  
                  {/* Price Badge on Hover */}
                  <div 
                    className="absolute pointer-events-none transform -translate-y-1/2 left-1 bg-emerald-800 text-white text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shadow-xs border border-emerald-500/40 z-20"
                    style={{ top: `${(activeCoord.y / svgHeight) * 100}%` }}
                  >
                    {displayPrice(activeHoverPoint.close)}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Timeframe Summary Analytics Cards - Compact & Clean Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="bg-slate-50 dark:bg-zinc-800/50 p-2.5 sm:p-3 rounded-xl border border-slate-200/60 dark:border-zinc-700/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {activeTimeframe} High
              </span>
              <div className="font-mono text-xs sm:text-sm font-bold text-[#0b1c30] dark:text-white mt-0.5">
                {displayPrice(highestPrice)}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-800/50 p-2.5 sm:p-3 rounded-xl border border-slate-200/60 dark:border-zinc-700/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {activeTimeframe} Low
              </span>
              <div className="font-mono text-xs sm:text-sm font-bold text-[#0b1c30] dark:text-white mt-0.5">
                {displayPrice(lowestPrice)}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-800/50 p-2.5 sm:p-3 rounded-xl border border-slate-200/60 dark:border-zinc-700/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Average Rate
              </span>
              <div className="font-mono text-xs sm:text-sm font-bold text-[#0b1c30] dark:text-white mt-0.5">
                {displayPrice(avgPrice)}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-800/50 p-2.5 sm:p-3 rounded-xl border border-slate-200/60 dark:border-zinc-700/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {activeTimeframe} Movement
              </span>
              <div className={`font-mono text-xs sm:text-sm font-bold flex items-center gap-1 mt-0.5 ${
                timeframeChangePct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
              }`}>
                {timeframeChangePct >= 0 ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
                <span>{timeframeChangePct >= 0 ? "+" : ""}{timeframeChangePct.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </section>

        {/* 30-Day Historical Gold Price Table Section - Professional Financial Table */}
        <section className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden flex flex-col">
          <div className="p-3.5 sm:p-5 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center flex-wrap gap-2.5">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#0b1c30] dark:text-white flex items-center gap-2">
                <span>30-Day Gold Price History in {currentConfig.name}</span>
                <span className="text-xs font-normal text-slate-400">({currentConfig.currencyCode})</span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Daily historical rates for 24K, 22K, 21K, 18K gold and silver per gram
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={handleDownloadCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 text-[#765b00] dark:text-amber-400 rounded-lg font-bold text-xs hover:bg-amber-500/20 transition-all cursor-pointer border border-amber-500/20 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" /> 
                <span>Download CSV</span>
              </button>
            </div>
          </div>

          {/* Unified Responsive Table with Sticky Date Column on Mobile */}
          <div className="overflow-x-auto relative">
            <table className="w-full text-left border-collapse min-w-[580px] sm:min-w-full">
              <thead className="bg-slate-900 dark:bg-zinc-800 text-white font-bold border-b-2 border-amber-500">
                <tr>
                  <th className="sticky left-0 bg-slate-900 dark:bg-zinc-800 z-10 px-3.5 sm:px-5 py-2.5 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)] text-left text-white text-[11px] sm:text-xs font-bold tracking-tight">
                    Date
                  </th>
                  <th className="px-3 sm:px-4 py-2.5 text-right font-bold text-white text-[11px] sm:text-xs">24K (1g)</th>
                  <th className="px-3 sm:px-4 py-2.5 text-right font-bold text-white text-[11px] sm:text-xs">22K (1g)</th>
                  <th className="px-3 sm:px-4 py-2.5 text-right font-bold text-white text-[11px] sm:text-xs">21K (1g)</th>
                  <th className="px-3 sm:px-4 py-2.5 text-right font-bold text-white text-[11px] sm:text-xs">18K (1g)</th>
                  <th className="px-3 sm:px-4 py-2.5 text-right font-bold text-white text-[11px] sm:text-xs">Silver (100g)</th>
                  <th className="px-3 sm:px-5 py-2.5 text-right font-bold text-white text-[11px] sm:text-xs">Change</th>
                </tr>
              </thead>
              <tbody className="text-xs font-mono text-[#0b1c30] dark:text-zinc-100 divide-y divide-slate-100 dark:divide-zinc-800">
                {displayedHistoryRows.map((row) => (
                  <tr 
                    key={row.date} 
                    className={`hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors ${
                      row.isToday ? "bg-amber-500/5 dark:bg-amber-500/10 font-bold" : ""
                    }`}
                  >
                    <td className="sticky left-0 bg-white dark:bg-zinc-900 z-10 px-3.5 sm:px-5 py-2.5 font-sans font-medium text-xs whitespace-nowrap shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-800 dark:text-zinc-200">{row.date}</span>
                        {row.isToday && (
                          <span className="px-1.5 py-0.2 text-[8px] font-black uppercase bg-[#765b00] text-white rounded-full">
                            Today
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 sm:px-4 py-2.5 font-bold text-[#765b00] dark:text-amber-400 text-right whitespace-nowrap">
                      {currentConfig.currencySymbol}{row.p24k.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 sm:px-4 py-2.5 text-slate-800 dark:text-zinc-200 text-right whitespace-nowrap">
                      {currentConfig.currencySymbol}{row.p22k.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 sm:px-4 py-2.5 text-slate-600 dark:text-zinc-300 text-right whitespace-nowrap">
                      {currentConfig.currencySymbol}{row.p21k.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 sm:px-4 py-2.5 text-slate-500 dark:text-zinc-400 text-right whitespace-nowrap">
                      {currentConfig.currencySymbol}{row.p18k.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 sm:px-4 py-2.5 text-slate-500 dark:text-zinc-400 text-right whitespace-nowrap">
                      {currentConfig.currencySymbol}{row.pSilver100.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className={`px-3 sm:px-5 py-2.5 font-bold text-right whitespace-nowrap ${
                      row.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}>
                      {row.change}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Pagination / Expand Toggle - Keeps Mobile Experience Clean & Compact */}
          <div className="p-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-800/30 text-xs">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">
              Showing {displayedHistoryRows.length} of {historyRows.length} historical entries
            </span>
            {visibleRowsCount < historyRows.length ? (
              <button
                onClick={() => setVisibleRowsCount(historyRows.length)}
                className="px-3 py-1 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-[#765b00] dark:text-amber-400 font-bold rounded-lg border border-slate-200 dark:border-zinc-700 transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
              >
                <span>View All 30 Days</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => setVisibleRowsCount(10)}
                className="px-3 py-1 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-bold rounded-lg border border-slate-200 dark:border-zinc-700 transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
              >
                <span>Show Less (10 Days)</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* Professional Market Intelligence & Dynamics Guide Section */}
        <section className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-3.5 sm:p-5 lg:p-6 space-y-3.5 sm:space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#765b00] dark:text-amber-400 shrink-0" />
            <h2 className="font-display font-extrabold text-base sm:text-lg text-[#0b1c30] dark:text-white">
              Understanding Gold Price History &amp; Market Movements
            </h2>
          </div>
          <div className="text-slate-600 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed space-y-3">
            <p>
              Historical gold price trends reflect macroeconomic changes, currency volatility, central bank reserves, and precious metals demand. Tracking historical fluctuations assists retail buyers, jewelry makers, and investors in identifying ideal entry points.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-zinc-800/50 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                <span className="font-bold text-[#0b1c30] dark:text-white block text-xs sm:text-sm">
                  1. Central Bank Monetary Policy &amp; Rates
                </span>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400">
                  Global interest rate decisions from institutions like the US Federal Reserve, European Central Bank, and regional banks directly shape investor sentiment toward safe-haven physical gold.
                </p>
              </div>
              <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-zinc-800/50 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                <span className="font-bold text-[#0b1c30] dark:text-white block text-xs sm:text-sm">
                  2. Foreign Currency Exchange &amp; Local Duties
                </span>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400">
                  Because global spot gold is quoted in USD per troy ounce, regional retail prices in {currentConfig.name} ({currentConfig.currencyCode}) reflect local currency movements, import duties, and VAT/GST tariffs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Historical FAQ Accordion Section - Compact & User-Friendly */}
        <section className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-3.5 sm:p-5 lg:p-6 space-y-3 sm:space-y-4">
          <h2 className="font-display font-bold text-base sm:text-lg text-[#0b1c30] dark:text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#765b00] dark:text-amber-400" />
            Frequently Asked Questions on Gold Price History
          </h2>
          <div className="space-y-2 sm:space-y-2.5">
            {historyFaqs.map((faq, idx) => (
              <div key={idx} className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex justify-between items-center p-3 sm:p-3.5 text-left font-bold text-xs sm:text-sm text-[#0b1c30] dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-all cursor-pointer"
                >
                  <span className="pr-2">{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-[#765b00] dark:text-amber-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <div className="p-3 sm:p-3.5 pt-0 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 bg-slate-50/50 dark:bg-zinc-800/30 leading-relaxed border-t border-slate-100 dark:border-zinc-800/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

      </main>

      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
