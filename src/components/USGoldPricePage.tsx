import React, { useState, useEffect, useMemo } from "react";
import { 
  ArrowUp, 
  ArrowDown, 
  Coins, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  Globe, 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  Calculator, 
  ArrowRightLeft, 
  Check, 
  Copy,
  ExternalLink,
  Info,
  Layers,
  Flame,
  Scale,
  Share2,
  Star,
  DollarSign,
  Calendar
} from "lucide-react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import CountryFlag from "./CountryFlag";
import FullNewsArticleModal from "./FullNewsArticleModal";
import { 
  getStoredGlobalCountryRates, 
  fetchAndSyncGlobalCountryRates, 
  fetchGlobalCountryRatesFromApi,
  subscribeToGlobalCountryRates, 
  GlobalCountryRatesMap,
  getStoredIndiaRates,
  subscribeToIndiaGoldPriceUpdates,
  IndiaGoldSyncData
} from "../lib/goldPriceSync";
import {
  getStoredUSHistoryLog,
  subscribeToUSHistoryLog,
  getUSGoldChartDataPoints,
  getUS30DayHistoryRows,
  getUSPerformanceBenchmarks,
  buildSmoothSvgPath,
  buildSmoothAreaPath,
} from "../lib/usChartHistory";
import { 
  fetchNewsArticlesFromApi, 
  getLocalNewsArticles, 
  subscribeNewsUpdates, 
  NewsArticleItem 
} from "../lib/newsStore";

interface USGoldPricePageProps {
  onNavigateToScreen: (screenId: string, specificPath?: string) => void;
}

type PurityType = "24K" | "22K" | "21K" | "18K" | "14K" | "Silver";
type WeightUnitType = "Gram" | "Ounce" | "Tola" | "Vori" | "Kilogram";

const UNIT_CONVERSIONS_TO_GRAM: Record<WeightUnitType, number> = {
  "Gram": 1.0,
  "Ounce": 31.1035, // troy ounce for gold
  "Tola": 11.6638,
  "Vori": 11.6638,
  "Kilogram": 1000.0,
};

export default function USGoldPricePage({ onNavigateToScreen }: USGoldPricePageProps) {
  // Live Central Global Rates & India Rates
  const [globalRatesMap, setGlobalRatesMap] = useState<GlobalCountryRatesMap>(() => getStoredGlobalCountryRates());
  const [indiaRates, setIndiaRates] = useState<IndiaGoldSyncData>(() => getStoredIndiaRates());
  const [usHistoryLog, setUsHistoryLog] = useState<Record<string, number>>(() => getStoredUSHistoryLog());
  
  // Live News State
  const [countryNewsList, setCountryNewsList] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleItem | null>(null);

  // Time & Status
  const [localTime, setLocalTime] = useState<string>("10:30 AM ET");
  const [currentDateStr, setCurrentDateStr] = useState<string>("May 12, 2024");

  // Chart Controls & Interactive Hover State (restored 1 step ago)
  const [chartKarat, setChartKarat] = useState<"24k" | "22k" | "21k" | "18k" | "silver">("24k");
  const [chartUnit, setChartUnit] = useState<"Gram" | "Oz" | "Vori" | "Tola" | "KG">("Gram");
  const [activeTimeframe, setActiveTimeframe] = useState<string>("1 YEAR");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Table Unit Toggle Filter (GRAM, OUNCE, KILOGRAM, TOLA)
  const [tableUnit, setTableUnit] = useState<"GRAM" | "OUNCE" | "KILOGRAM" | "TOLA">("GRAM");

  // History Expand State
  const [showAllHistory, setShowAllHistory] = useState(false);

  // Highlights Expand State
  const [isHighlightsExpanded, setIsHighlightsExpanded] = useState(false);

  // Market Summary More Modal State
  const [showMarketModal, setShowMarketModal] = useState(false);

  // Calculator State
  const [calcTab, setCalcTab] = useState<"weight" | "price">("weight");
  const [calcWeight, setCalcWeight] = useState<number>(1);
  const [calcUnit, setCalcUnit] = useState<WeightUnitType>("Gram");
  const [calcPurity, setCalcPurity] = useState<PurityType>("24K");
  const [calcPriceAmount, setCalcPriceAmount] = useState<number>(1000);
  const [calcTargetUnit, setCalcTargetUnit] = useState<WeightUnitType>("Gram");

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Share & Favorite button states
  const [isCopied, setIsCopied] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  // Auto-sync rates and news on mount
  useEffect(() => {
    window.scrollTo(0, 0);

    const fresh = fetchAndSyncGlobalCountryRates();
    setGlobalRatesMap(fresh);
    fetchGlobalCountryRatesFromApi()
      .then((apiRates) => {
        setGlobalRatesMap(apiRates);
        setUsHistoryLog(getStoredUSHistoryLog());
      })
      .catch(() => {});

    const unsubscribeRates = subscribeToGlobalCountryRates((updated) => {
      setGlobalRatesMap(updated);
    });

    const unsubscribeUsHistory = subscribeToUSHistoryLog((log) => {
      setUsHistoryLog(log);
    });

    const unsubscribeIndia = subscribeToIndiaGoldPriceUpdates((updated) => {
      setIndiaRates(updated);
    });

    // Cross-tab and admin update listener
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || e.key === "goldmonitor_global_country_rates_v4") {
        setGlobalRatesMap(getStoredGlobalCountryRates());
      }
      if (!e.key || e.key === "goldmonitor_us_history_log_v1") {
        setUsHistoryLog(getStoredUSHistoryLog());
      }
      if (!e.key || e.key === "goldmonitor_india_rates_v1") {
        setIndiaRates(getStoredIndiaRates());
      }
    };
    window.addEventListener("storage", handleStorageChange);

    // Refresh when user focuses tab
    const handleFocus = () => {
      setGlobalRatesMap(getStoredGlobalCountryRates());
      setUsHistoryLog(getStoredUSHistoryLog());
      setIndiaRates(getStoredIndiaRates());
    };
    window.addEventListener("focus", handleFocus);

    fetchNewsArticlesFromApi().then((data) => {
      if (data && data.length > 0) setCountryNewsList(data);
    });
    const unsubscribeNews = subscribeNewsUpdates((updated) => {
      setCountryNewsList(updated);
    });

    const updateTime = () => {
      try {
        const now = new Date();
        const timeStr = now.toLocaleTimeString("en-US", {
          timeZone: "America/New_York",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        setLocalTime(`${timeStr} ET`);

        const dateStr = now.toLocaleDateString("en-US", {
          timeZone: "America/New_York",
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        setCurrentDateStr(dateStr);
      } catch {
        setLocalTime("10:30 AM ET");
      }
    };

    updateTime();
    const timer = setInterval(updateTime, 10000);

    return () => {
      unsubscribeRates();
      unsubscribeUsHistory();
      unsubscribeIndia();
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
      unsubscribeNews();
      clearInterval(timer);
    };
  }, []);

  // Dynamic Popular Countries list synced with central store & admin overrides
  const popularCountries = useMemo(() => {
    const list = [
      {
        name: "India",
        code: "IN",
        screenId: "india",
        path: "/india-gold-price",
        fallbackSymbol: "₹",
        fallbackRate: 7850,
      },
      {
        name: "United Kingdom",
        code: "GB",
        screenId: "uk",
        path: "/united-kingdom-gold-price",
        fallbackSymbol: "£",
        fallbackRate: 59.45,
      },
      {
        name: "Canada",
        code: "CA",
        screenId: "canada",
        path: "/canada-gold-price",
        fallbackSymbol: "CAD $",
        fallbackRate: 102.15,
      },
      {
        name: "Australia",
        code: "AU",
        screenId: "australia",
        path: "/australia-gold-price",
        fallbackSymbol: "A$",
        fallbackRate: 114.30,
      },
      {
        name: "United Arab Emirates",
        code: "AE",
        screenId: "uae",
        path: "/uae-gold-price",
        fallbackSymbol: "AED ",
        fallbackRate: 276.50,
      },
    ];

    return list.map((item) => {
      const detail = globalRatesMap[item.code];
      let rate = item.fallbackRate;
      let symbol = item.fallbackSymbol;

      if (item.code === "IN") {
        rate = indiaRates?.rates?.["24k"]?.pricePerGram || detail?.rates?.["24k"] || item.fallbackRate;
        symbol = detail?.currencySymbol || item.fallbackSymbol;
      } else if (detail?.rates && typeof detail.rates["24k"] === "number" && detail.rates["24k"] > 0) {
        rate = detail.rates["24k"];
        symbol = detail.currencySymbol || item.fallbackSymbol;
      }

      const formattedPrice = `${symbol}${rate.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

      return {
        ...item,
        price: formattedPrice,
        rawRate: rate,
      };
    });
  }, [globalRatesMap, indiaRates]);

  // Compute active reference rates for US directly from synchronized globalRatesMap
  const usRateDetail = globalRatesMap["US"];
  const usSyncedTimestamp =
    typeof usRateDetail?.lastUpdatedFormatted === "string"
      ? usRateDetail.lastUpdatedFormatted.replace(/\s*\(Manual Override\)\s*/gi, "").trim() || null
      : null;
  const isSyncedRate = Boolean(usSyncedTimestamp && typeof usRateDetail?.rates?.["24k"] === "number" && usRateDetail.rates["24k"] > 0);

  const activeRates = useMemo(() => {
    const raw24k = typeof usRateDetail?.rates?.["24k"] === "number" && usRateDetail.rates["24k"] > 0
      ? usRateDetail.rates["24k"]
      : 119.64;
    const rawSilver = typeof usRateDetail?.rates?.silver === "number" && usRateDetail.rates.silver > 0
      ? usRateDetail.rates.silver
      : 1.32;
    const changePct = typeof usRateDetail?.rates?.changePct === "string" && usRateDetail.rates.changePct.trim()
      ? usRateDetail.rates.changePct.trim()
      : "0.00%";
    const isUp = usRateDetail?.rates?.isUp !== undefined ? usRateDetail.rates.isUp : true;

    return {
      "24k": raw24k,
      "22k": typeof usRateDetail?.rates?.["22k"] === "number" && usRateDetail.rates["22k"] > 0
        ? usRateDetail.rates["22k"]
        : parseFloat((raw24k * (22 / 24)).toFixed(2)),
      "21k": typeof usRateDetail?.rates?.["21k"] === "number" && usRateDetail.rates["21k"] > 0
        ? usRateDetail.rates["21k"]
        : parseFloat((raw24k * (21 / 24)).toFixed(2)),
      "18k": typeof usRateDetail?.rates?.["18k"] === "number" && usRateDetail.rates["18k"] > 0
        ? usRateDetail.rates["18k"]
        : parseFloat((raw24k * (18 / 24)).toFixed(2)),
      "14k": parseFloat((raw24k * (14 / 24)).toFixed(2)),
      "10k": parseFloat((raw24k * (10 / 24)).toFixed(2)),
      "6k": parseFloat((raw24k * (6 / 24)).toFixed(2)),
      silver: rawSilver,
      changePct,
      isUp,
    };
  }, [usRateDetail]);

  // Derived spot prices (Standard International: 1 Troy Ounce = 31.1034768 grams, 1 Tola = 11.6638038 grams)
  const TROY_OZ_GRAMS = 31.1034768;
  const TOLA_GRAMS = 11.6638038;
  const spotGoldOunce = activeRates["24k"] * TROY_OZ_GRAMS;
  const goldFuturesOunce = spotGoldOunce * 1.0031;
  const spotSilverOunce = activeRates.silver * TROY_OZ_GRAMS;

  // Dynamic percentage and dollar changes (no invented fallback when absent)
  const pctNum = Math.abs(parseFloat(activeRates.changePct.replace(/[^0-9.-]/g, "")) || 0);
  const spotGoldOunceChange = spotGoldOunce * (pctNum / 100);
  const spotGoldGramChange = activeRates["24k"] * (pctNum / 100);
  const signedChangeLabel = pctNum > 0
    ? `${activeRates.isUp ? "+" : "-"}${pctNum.toFixed(2)}%`
    : "0.00%";

  // Reference timestamp label for United States highlights (never claim browser load clock as feed update time)
  const usHighlightsDate = usSyncedTimestamp || "the latest reference update";

  // Dynamic Gold Performance / Ounce 24K table data for USA page (derived from chart reports & US rate)
  const usGoldPerformance = useMemo(() => {
    return getUSPerformanceBenchmarks(activeRates["24k"], activeRates.isUp, pctNum);
  }, [activeRates, pctNum, usHistoryLog]);

  const getHeroMult = (unit: string) => {
    if (unit === "Gram") return 1;
    if (unit === "Oz") return 31.1034768;
    if (unit === "Vori" || unit === "Tola") return 11.6638038;
    if (unit === "KG") return 1000;
    return 1;
  };

  // Active live base rate per gram directly from live price cards
  const activeCardGramRate = (activeRates[chartKarat] !== undefined) 
    ? Number(activeRates[chartKarat]) 
    : Number(activeRates["24k"]);

  // Generate dynamic chart points derived directly from screenshot reports, live US price, and recorded history
  const getChartDataPoints = () => {
    return getUSGoldChartDataPoints({
      timeframe: activeTimeframe,
      live24k: activeRates["24k"],
      activeGramRate: activeCardGramRate,
      unitMult: getHeroMult(chartUnit),
    });
  };

  const chartData = getChartDataPoints();
  const minChartPrice = Math.min(...chartData.map(d => d.low));
  const maxChartPrice = Math.max(...chartData.map(d => d.high));
  const activeHoverPoint = hoverIndex !== null && chartData[hoverIndex] ? chartData[hoverIndex] : chartData[chartData.length - 1];

  // Dynamic Y-axis min/max calculation so the curve is beautifully centered with zero wasted vertical space
  const rawIndices = chartData.map((d) => d.rawIndex);
  const minRaw = Math.min(...rawIndices);
  const maxRaw = Math.max(...rawIndices);
  const rawSpan = Math.max(0.01, maxRaw - minRaw);
  // Tight vertical framing so peaks & troughs match the reference screenshot proportions
  const padSpan = Math.max(rawSpan * 0.04, maxRaw * 0.0015);
  const minYIndex = minRaw - padSpan;
  const maxYIndex = maxRaw + padSpan;

  // Optimized SVG dimensions: 700x270 gives clear aspect ratio on both mobile and desktop
  const svgWidth = 700;
  const svgHeight = 270;
  const paddingLeft = 66;
  const paddingRight = 16;
  const paddingTop = 18;
  const paddingBottom = 34;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // 5 evenly spaced Y-axis ticks across the dynamic data range (top peak to bottom trough)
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

  const formatVal = (v: number, digits = 0) => '$' + v.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const handleChartMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const idx = Math.round(pct * (chartData.length - 1));
    setHoverIndex(idx);
  };

  // Dynamic 30-day History Rows matched 1-to-1 with Month report & persistent usHistoryLog
  const historyRows = useMemo(() => {
    return getUS30DayHistoryRows(activeRates["24k"]);
  }, [activeRates, usHistoryLog]);

  const displayedHistoryRows = showAllHistory ? historyRows : historyRows.slice(0, 5);

  // Dynamic Calculator Results for both Weight Mode and Price Mode
  const calcPurityGramRate = useMemo(() => {
    if (calcPurity === "22K") return activeRates["22k"];
    if (calcPurity === "21K") return activeRates["21k"];
    if (calcPurity === "18K") return activeRates["18k"];
    if (calcPurity === "14K") return activeRates["14k"];
    if (calcPurity === "Silver") return activeRates.silver;
    return activeRates["24k"];
  }, [calcPurity, activeRates]);

  // When calculating total price from weight
  const calcWeightResult = useMemo(() => {
    const mult = UNIT_CONVERSIONS_TO_GRAM[calcUnit] || 1;
    const totalGrams = (calcWeight || 0) * mult;
    const totalAmount = totalGrams * calcPurityGramRate;
    return {
      totalAmount,
      totalGrams,
      gramRate: calcPurityGramRate,
    };
  }, [calcWeight, calcUnit, calcPurityGramRate]);

  // When calculating gold quantity from cash budget / price
  const calcPriceResult = useMemo(() => {
    const budget = Number(calcPriceAmount) || 0;
    const totalGrams = calcPurityGramRate > 0 ? budget / calcPurityGramRate : 0;
    const targetMult = UNIT_CONVERSIONS_TO_GRAM[calcTargetUnit] || 1;
    const targetQuantity = totalGrams / targetMult;

    return {
      budget,
      totalGrams,
      targetQuantity,
      targetUnit: calcTargetUnit,
      gramRate: calcPurityGramRate,
      breakdown: {
        gram: totalGrams,
        tola: totalGrams / 11.6638,
        vori: totalGrams / 11.6638,
        ounce: totalGrams / 31.1035,
        kilogram: totalGrams / 1000,
      },
    };
  }, [calcPriceAmount, calcTargetUnit, calcPurityGramRate]);

  // Latest news items: Only published articles specifically targeting US
  const latestNews = useMemo(() => {
    const published = countryNewsList.filter((art) => !art.status || art.status === "published");

    // Strictly articles targeting US/USA
    const usNews = published.filter((art) => {
      const targetCodes = (art.targetCountries || (art.targetCountry ? [art.targetCountry] : [])).map((c) => (c || "").toUpperCase());
      const region = (art.region || "").toUpperCase();
      return (
        targetCodes.includes("US") ||
        targetCodes.includes("USA") ||
        targetCodes.includes("UNITED STATES") ||
        region === "US" ||
        region === "USA" ||
        region === "UNITED STATES"
      );
    });

    return usNews.slice(0, 4);
  }, [countryNewsList]);

  // FAQ items
  const faqs = [
    {
      q: "What is the price of 24K gold in the USA today?",
      a: `The reference international spot price of 24K (99.9% pure) gold in the United States is $${activeRates["24k"].toFixed(2)} per gram ($${spotGoldOunce.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per troy ounce, or $${(activeRates["24k"] * TOLA_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per tola). Verified live US retail dealer quotes are not connected; retail purchases include dealer premiums and applicable taxes.`,
    },
    {
      q: "What is the price of 1 ounce of 24K gold today?",
      a: "The price for 1 ounce of 24K gold is always measured in troy ounces, which consist of roughly 31.1035 grams of gold. Since the gold market internationally is constantly changing, the USD value of a troy ounce can change on a daily basis.",
    },
    {
      q: "What is the 22K gold price per gram in the USA?",
      a: "The cost per gram for 22K gold is less than that of 24K gold as 22K gold contains around 91.6% gold. However, the real cost can fluctuate based on international gold rates and exchange rates.",
    },
    {
      q: "What is the 14K gold price per gram in the USA?",
      a: "The 14K gold price per gram in the USA depends on the current international gold price and the quality of the material. 14K gold consists of about 58.3% of pure gold, and the rest of the material includes other elements. Hence, the market price can be affected by the changes in gold prices, although jewelry prices may include additional costs.",
    },
    {
      q: "What is the 10K gold price per gram in the USA?",
      a: "The 10K gold price per gram is based on the current gold market price and the purity of the metal. 10K gold contains about 41.7% of pure gold, which makes it less valuable compared to 14K, 18K, 22K and 24K gold. The price of jewelry may vary depending on the design and other factors.",
    },
    {
      q: "What is the 18K gold price per gram in the USA?",
      a: "The 18K gold price per gram is affected by the current international gold price because 18K gold consists of about 75% of pure gold. GoldMonitor provides the most current 18K rate according to the current price, while the real jewelry price may vary due to the manufacturing expenses and other fees.",
    },
    {
      q: "What is the international gold rate?",
      a: "The international gold price usually represents the value of gold in the world market and is usually quoted in US dollars per ounce. The international gold price serves as the standard for determining the price of gold in America and elsewhere.",
    },
    {
      q: "What is the silver and gold price today in the USA?",
      a: "Gold and silver are precious metals; however, their prices are different and usually quoted separately. GoldMonitor quotes gold prices according to the purity and units, while silver prices are given separately in order to provide clear and accurate market rates.",
    },
  ];

  return (
    <div className="bg-[#f8f9fc] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 min-h-screen transition-colors duration-200">
      {/* Existing Header Navbar */}
      <HeaderNavbar activeScreen="usa" onNavigateToScreen={onNavigateToScreen} />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
        
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <button 
            onClick={() => onNavigateToScreen("prices", "/")}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Home
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <button 
            onClick={() => onNavigateToScreen("countries", "/countries")}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Countries
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-[#0b1c30] dark:text-white font-bold">United States</span>
        </nav>

        {/* Page Title Header with Flag and Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-8 rounded-md overflow-hidden shadow-xs border border-slate-200 dark:border-zinc-700 shrink-0">
              <CountryFlag code="US" countryName="United States" size="lg" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Gold Price in USA Today
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5 max-w-3xl leading-relaxed">
                International spot gold reference prices in US Dollars (USD) for 24K, 22K, 21K, 18K &amp; 14K per gram, troy ounce, and tola — separated from retail dealer pricing.
              </p>
            </div>
          </div>

          {/* Action Buttons: Share & Add to Favorites */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href);
                  setIsCopied(true);
                  setTimeout(() => setIsCopied(false), 2000);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
              <span>{isCopied ? "Copied!" : "Share"}</span>
            </button>

            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a1120] hover:bg-[#16233b] dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Star className={`w-3.5 h-3.5 ${isFavorite ? "fill-amber-400 text-amber-400 dark:fill-zinc-950 dark:text-zinc-950" : "fill-amber-400 text-amber-400 dark:fill-zinc-950 dark:text-zinc-950"}`} />
              <span>{isFavorite ? "Favorited" : "Add to Favorites"}</span>
            </button>
          </div>
        </div>

        {/* International Spot Gold Price Cards */}
        <section aria-label="International Spot Gold Price by Karat" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              International Spot Gold Price (USD)
            </h2>
            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
              isSyncedRate
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
            }`}>
              {isSyncedRate ? "SYNCED RATE" : "REFERENCE RATE"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {/* Card 1: 24K Gold */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="w-3.5 h-3.5" />
                <span>24K Gold</span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  ${activeRates["24k"].toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Per Gram (99.9%)</div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                  ${(activeRates["24k"] * TROY_OZ_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/oz · ${(activeRates["24k"] * TOLA_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/tola
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="text-[10px]">{pctNum === 0 ? "•" : activeRates.isUp ? "▲" : "▼"}</span>
                <span>{signedChangeLabel}</span>
              </div>
            </div>

            {/* Card 2: 22K Gold */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="w-3.5 h-3.5" />
                <span>22K Gold</span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  ${activeRates["22k"].toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Per Gram (91.7%)</div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                  ${(activeRates["22k"] * TROY_OZ_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/oz · ${(activeRates["22k"] * TOLA_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/tola
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="text-[10px]">{pctNum === 0 ? "•" : activeRates.isUp ? "▲" : "▼"}</span>
                <span>{signedChangeLabel}</span>
              </div>
            </div>

            {/* Card 3: 21K Gold */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="w-3.5 h-3.5" />
                <span>21K Gold</span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  ${activeRates["21k"].toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Per Gram (87.5%)</div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                  ${(activeRates["21k"] * TROY_OZ_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/oz
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="text-[10px]">{pctNum === 0 ? "•" : activeRates.isUp ? "▲" : "▼"}</span>
                <span>{signedChangeLabel}</span>
              </div>
            </div>

            {/* Card 4: 18K Gold */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="w-3.5 h-3.5" />
                <span>18K Gold</span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  ${activeRates["18k"].toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Per Gram (75.0%)</div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                  ${(activeRates["18k"] * TROY_OZ_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/oz · ${(activeRates["18k"] * TOLA_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/tola
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="text-[10px]">{pctNum === 0 ? "•" : activeRates.isUp ? "▲" : "▼"}</span>
                <span>{signedChangeLabel}</span>
              </div>
            </div>

            {/* Card 5: 14K Gold */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="w-3.5 h-3.5" />
                <span>14K Gold</span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  ${activeRates["14k"].toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Per Gram (58.3%)</div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                  ${(activeRates["14k"] * TROY_OZ_GRAMS).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/oz
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="text-[10px]">{pctNum === 0 ? "•" : activeRates.isUp ? "▲" : "▼"}</span>
                <span>{signedChangeLabel}</span>
              </div>
            </div>

            {/* Card 6: Silver */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-zinc-400">
                <Layers className="w-3.5 h-3.5" />
                <span>Silver</span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
                  ${spotSilverOunce.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Per Troy Ounce</div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                  ${activeRates.silver.toFixed(2)}/gram
                </div>
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                Reference spot
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: Table + Chart (8 Cols) */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            
            {/* Box 1: Gold Price in United States (USD) Table (Theme Matched & Mobile-Optimized No-Scroll) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-2.5 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
              
              {/* Header Title & Status */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 pb-1 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                    USA Live Gold Rates per Ounce, Gram, Kilogram &amp; Tola
                  </h2>
                  <span className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold rounded-full border ${
                    isSyncedRate
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                  }`}>
                    {isSyncedRate ? "SYNCED RATE" : "REFERENCE RATE"}
                  </span>
                </div>
                <div className="text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium">
                  {usSyncedTimestamp ? `Source updated: ${usSyncedTimestamp}` : "Reference rate (source timestamp unavailable)"}
                </div>
              </div>

              {/* 4 Unit Tabs Bar: GRAM | OUNCE | KILOGRAM | TOLA */}
              <div className="grid grid-cols-4 gap-1 sm:gap-2">
                {(["GRAM", "OUNCE", "KILOGRAM", "TOLA"] as const).map((unit) => {
                  const isActive = tableUnit === unit;
                  return (
                    <button
                      key={unit}
                      onClick={() => setTableUnit(unit)}
                      className={`py-1.5 sm:py-2.5 px-0.5 sm:px-3 text-center text-[10px] xs:text-[11px] sm:text-sm font-bold uppercase tracking-wider transition-all cursor-pointer rounded-xs border select-none ${
                        isActive
                          ? "bg-[#765b00] border-[#765b00] text-white shadow-xs dark:bg-amber-500 dark:border-amber-400 dark:text-zinc-950 font-black"
                          : "bg-slate-800 border-slate-700 text-white hover:bg-slate-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-750 font-semibold"
                      }`}
                    >
                      {unit}
                    </button>
                  );
                })}
              </div>

              {/* Spot Rate Table (derived directly from activeRates; no invented High/Low columns) */}
              <div className="rounded-lg border border-slate-200/90 dark:border-zinc-800 overflow-hidden w-full">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-slate-900 dark:bg-zinc-800 text-white font-bold border-b-2 border-amber-500">
                      <th className="w-[44%] py-2 sm:py-2.5 px-2 sm:px-3 text-left font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <CountryFlag code="US" className="w-5 h-3.5 rounded-2xs inline-block shadow-2xs" />
                          <span>Purity / Unit</span>
                        </span>
                      </th>
                      <th className="w-[30%] py-2 sm:py-2.5 px-1 sm:px-3 text-right font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">
                        {tableUnit === "GRAM"
                          ? "Spot Gram/USD"
                          : tableUnit === "OUNCE"
                          ? "Spot Oz/USD"
                          : tableUnit === "KILOGRAM"
                          ? "Spot Kilo/USD"
                          : "Spot Tola/USD"}
                      </th>
                      <th className="w-[26%] py-2 sm:py-2.5 px-2 sm:px-3 text-right font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">
                        Indicative Change
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200/80 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                    {(() => {
                      const mult = tableUnit === "GRAM"
                        ? 1
                        : tableUnit === "OUNCE"
                        ? TROY_OZ_GRAMS
                        : tableUnit === "KILOGRAM"
                        ? 1000
                        : TOLA_GRAMS;

                      const unitLabel = tableUnit === "GRAM"
                        ? "1 GRAM"
                        : tableUnit === "OUNCE"
                        ? "1 TROY OZ"
                        : tableUnit === "KILOGRAM"
                        ? "1 KG"
                        : "1 TOLA";

                      const purityRows = [
                        { label: `${unitLabel} GOLD 24K (99.9%)`, perGram: activeRates["24k"] },
                        { label: `${unitLabel} GOLD 22K (91.7%)`, perGram: activeRates["22k"] },
                        { label: `${unitLabel} GOLD 21K (87.5%)`, perGram: activeRates["21k"] },
                        { label: `${unitLabel} GOLD 18K (75.0%)`, perGram: activeRates["18k"] },
                        { label: `${unitLabel} GOLD 14K (58.3%)`, perGram: activeRates["14k"] },
                        { label: `${unitLabel} GOLD 10K (41.7%)`, perGram: activeRates["10k"] },
                        { label: `${unitLabel} GOLD 6K (25.0%)`, perGram: activeRates["6k"] },
                      ];

                      const changeFactor = (pctNum / 100) * (activeRates.isUp ? 1 : -1);

                      return purityRows.map((row, idx) => {
                        const price = row.perGram * mult;
                        const change = price * changeFactor;

                        return (
                          <tr
                            key={idx}
                            className="hover:bg-slate-50/90 dark:hover:bg-zinc-800/50 transition-colors"
                          >
                            <td className="w-[44%] py-2 sm:py-2.5 px-2 sm:px-3 font-sans font-bold text-slate-900 dark:text-zinc-100 text-[11px] xs:text-xs sm:text-sm uppercase tracking-tight truncate leading-tight">
                              {row.label}
                            </td>
                            <td className="w-[30%] py-2 sm:py-2.5 px-1 sm:px-3 text-right font-bold text-slate-950 dark:text-white font-sans text-xs xs:text-[13px] sm:text-base tracking-tight tabular-nums whitespace-nowrap">
                              ${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className={`w-[26%] py-2 sm:py-2.5 px-2 sm:px-3 text-right font-sans font-semibold text-[11px] xs:text-xs sm:text-sm tracking-tight tabular-nums whitespace-nowrap ${
                              pctNum === 0
                                ? "text-slate-500 dark:text-zinc-400"
                                : change >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}>
                              {pctNum === 0
                                ? "—"
                                : change >= 0
                                ? `+$${change.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                : `-$${Math.abs(change).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                Spot values above reflect GoldMonitor&apos;s synchronized US reference rate converted by standard weight (1 troy oz = 31.1035 g; 1 tola = 11.6638 g). The change column shows an indicative daily percentage move, not a verified intraday high/low range.
              </p>

            </div>

            {/* Box 1.2: Today United States Gold Price Highlights (SEO-Friendly with Real-Time Rates & Expandable Reader) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3.5 sm:p-5 shadow-xs space-y-3">
              <div className="pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Today United States Gold Price Highlights
                </h3>
              </div>

              <div className="relative">
                <div
                  className={
                    !isHighlightsExpanded
                      ? "line-clamp-4 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal"
                      : "space-y-3 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal"
                  }
                >
                  <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                    The spot <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price per gram</strong> in the United States today, {usHighlightsDate}, stands at ${activeRates["24k"].toFixed(2)} for pure 24K bullion, with the spot gold ounce trading at ${spotGoldOunce.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, {activeRates.isUp ? "up" : "down"} by ${spotGoldOunceChange.toFixed(2)} ({pctNum.toFixed(2)}%) from yesterday’s benchmark rate. Investors tracking <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> or checking the <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate today washington</strong> will note active trading volume across COMEX futures and spot bullion desks amidst treasury yields and US dollar shifts.
                  </p>
                  <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                    For fine jewelry buyers and retail collectors comparing popular karat purities, the current <strong className="font-semibold text-slate-800 dark:text-zinc-200">18k gold price per gram</strong> is ${activeRates["18k"].toFixed(2)}, while the widely popular <strong className="font-semibold text-slate-800 dark:text-zinc-200">14k gold price per gram</strong> stands at ${activeRates["14k"].toFixed(2)}. For everyday durable jewelry, the budget-friendly <strong className="font-semibold text-slate-800 dark:text-zinc-200">10k gold price per gram</strong> is trading at ${activeRates["10k"].toFixed(2)}, alongside 22K luxury jewelry at ${activeRates["22k"].toFixed(2)} per gram.
                  </p>
                  <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                    Physical white metal demand also continues strong alongside bullion. Examining the <strong className="font-semibold text-slate-800 dark:text-zinc-200">silver gold silver price</strong> ratio provides essential guidance for precious metal portfolios, with 1 ounce of spot silver priced at ${spotSilverOunce.toFixed(2)} (${activeRates.silver.toFixed(2)} per gram). Bullion investors trading 1 oz American Gold Eagles, Canadian Maple Leafs, and fine silver rounds can rely on these live benchmarks for accurate valuation.
                  </p>
                  <p>
                    Actual retail quotes may vary based on mint premiums, dealer buy-back spreads, state sales tax exemptions, and payment methods. Check back throughout market hours for continuous updates, live trend charts, and comprehensive US precious metals coverage.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsHighlightsExpanded(!isHighlightsExpanded)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer group"
                    aria-expanded={isHighlightsExpanded}
                  >
                    <span>{isHighlightsExpanded ? "Read less" : "Read more"}</span>
                    {isHighlightsExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 transition-transform group-hover:-translate-y-0.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Box 2: Live Gold & Silver Price Chart Card */}
            <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1.5 sm:gap-2.5 mb-2 sm:mb-3">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <h2 className="font-display font-bold text-sm sm:text-base md:text-lg text-[#0b1c30] dark:text-white leading-snug">
                    Live Gold &amp; Silver Price Chart in United States (USD)
                  </h2>
                  <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] sm:text-[10px] rounded-full font-bold uppercase border border-emerald-500/20 shrink-0">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                    LIVE
                  </div>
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
                    <span className="text-slate-300">O: <strong className="text-white font-semibold">${activeHoverPoint.open.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
                    <span className="text-emerald-400">H: <strong className="text-white font-semibold">${activeHoverPoint.high.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
                    <span className="text-rose-400">L: <strong className="text-white font-semibold">${activeHoverPoint.low.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
                    <span className="text-amber-300 font-bold">C: <strong className="text-amber-300 font-bold">${activeHoverPoint.close.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
                  </div>
                </div>

                {/* Interactive Main SVG Area - Fits neatly without bloated empty space */}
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
                      <linearGradient id="usGreenGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                        <stop offset="0%" stopColor="#c5e6c0" stopOpacity="0.80" />
                        <stop offset="100%" stopColor="#eaf5e8" stopOpacity="0.30" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid Lines & Highly Legible Y-Axis Price Ticks */}
                    {yAxisTicks.map((tickVal, idx) => {
                      const tickY = paddingTop + chartHeight * (1 - (tickVal - minYIndex) / (maxYIndex - minYIndex));
                      const displayPriceForTick = tickVal;

                      return (
                        <g key={idx}>
                          <line 
                            x1={paddingLeft} 
                            x2={svgWidth - paddingRight} 
                            y1={tickY} 
                            y2={tickY} 
                            stroke="currentColor" 
                            className="text-slate-200/80 dark:text-zinc-800" 
                            strokeWidth="1" 
                          />
                          <text 
                            x={paddingLeft - 8} 
                            y={tickY + 4.5} 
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
                    <path d={areaPathD} fill="url(#usGreenGrad)" />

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

                    {/* Horizontal X-Axis Milestone Date Labels (Enlarged & Sharp) */}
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
                        ${activeCoord.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </div>
                    </>
                  )}

                </div>

              </div>
            </div>

            {/* Box 3: Gold Price History in United States (30 Days) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3 sm:p-5 shadow-xs space-y-3">
              
              {/* Header */}
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                  Gold Price History in United States (30 Days)
                </h2>
                <button
                  onClick={() => setShowAllHistory(!showAllHistory)}
                  className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {showAllHistory ? "View Less" : "View More"}
                </button>
              </div>

              {/* History Table - Mobile Fit No-Scroll */}
              <div className="rounded-lg border border-slate-200/80 dark:border-zinc-800 overflow-hidden w-full">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-zinc-800/80 border-b border-slate-200 dark:border-zinc-800 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      <th className="w-[30%] py-2.5 sm:py-3 px-1.5 sm:px-3">Date</th>
                      <th className="w-[28%] py-2.5 sm:py-3 px-1 sm:px-3 text-right">
                        <span className="sm:hidden">24K / Gram</span>
                        <span className="hidden sm:inline">24K Gold (Per Gram)</span>
                      </th>
                      <th className="w-[21%] py-2.5 sm:py-3 px-1 sm:px-3 text-right">Change</th>
                      <th className="w-[21%] py-2.5 sm:py-3 px-1 sm:px-3 text-right">Change %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-[11px] sm:text-sm font-mono bg-white dark:bg-zinc-900">
                    {displayedHistoryRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                        <td className="w-[30%] py-2 sm:py-3 px-1.5 sm:px-3 font-sans font-medium text-slate-700 dark:text-zinc-300 text-[10px] xs:text-[11px] sm:text-sm whitespace-nowrap truncate">
                          {row.date}
                        </td>
                        <td className="w-[28%] py-2 sm:py-3 px-1 sm:px-3 text-right font-bold text-slate-900 dark:text-white text-[10px] xs:text-[11px] sm:text-sm whitespace-nowrap">
                          ${row.price.toFixed(2)}
                        </td>
                        <td className={`w-[21%] py-2 sm:py-3 px-1 sm:px-3 text-right font-bold text-[10px] xs:text-[11px] sm:text-sm whitespace-nowrap ${row.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                          {row.isUp ? `+$${row.change.toFixed(2)}` : `-$${Math.abs(row.change).toFixed(2)}`}
                        </td>
                        <td className={`w-[21%] py-2 sm:py-3 px-1 sm:px-3 text-right font-bold text-[10px] xs:text-[11px] sm:text-sm whitespace-nowrap ${row.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                          {row.changePct}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>

          </div>

          {/* RIGHT COLUMN: Sidebar Widgets (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Widget 0: Gold Rate in USA / Ounce 24K (SEO-Friendly & Dynamic) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="pb-2.5 border-b border-slate-200/80 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="text-base sm:text-[17px] font-bold text-slate-800 dark:text-zinc-100 tracking-tight">
                  Gold Rate in USA / Ounce 24K
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table 
                  className="w-full text-left border-collapse"
                  aria-label="Gold Rate in USA / Ounce 24K Historical Performance Table"
                >
                  <caption className="sr-only">
                    Historical returns and rate changes for 24K gold per ounce in USA (USD)
                  </caption>
                  <thead>
                    <tr className="text-xs sm:text-sm text-slate-900 dark:text-white font-bold">
                      <th className="py-2 px-3 font-bold text-left">Period</th>
                      <th className="py-2 px-3 font-bold text-center">Change</th>
                      <th className="py-2 px-3 font-bold text-right">Change %</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs sm:text-sm">
                    {usGoldPerformance.map((row, idx) => {
                      const isEven = idx % 2 === 0;
                      return (
                        <tr
                          key={row.period}
                          className={isEven ? "bg-[#f4f6f8] dark:bg-zinc-800/50" : "bg-white dark:bg-zinc-900"}
                        >
                          <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                            {row.period}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-center whitespace-nowrap font-semibold ${
                              row.isPositive
                                ? "text-[#00897b] dark:text-emerald-400"
                                : "text-[#e53935] dark:text-rose-500"
                            }`}
                          >
                            {row.changeStr}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right whitespace-nowrap font-semibold ${
                              row.isPositive
                                ? "text-[#00897b] dark:text-emerald-400"
                                : "text-[#e53935] dark:text-rose-500"
                            }`}
                          >
                            {row.pctStr}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Widget 1: Market Summary */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Market Summary
              </h3>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs font-mono">
                {/* Spot Gold */}
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-sans font-medium text-slate-700 dark:text-zinc-300">
                    <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Spot Gold (XAU/USD)</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      ${spotGoldOunce.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className={`text-[11px] font-bold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {activeRates.changePct}
                    </div>
                  </div>
                </div>

                {/* Gold Futures */}
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-sans font-medium text-slate-700 dark:text-zinc-300">
                    <TrendingUp className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Gold Futures (Jun 2024)</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      ${goldFuturesOunce.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-bold">+0.50%</div>
                  </div>
                </div>

                {/* Silver */}
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-sans font-medium text-slate-700 dark:text-zinc-300">
                    <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Silver (XAG/USD)</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      ${spotSilverOunce.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-bold">+0.35%</div>
                  </div>
                </div>

                {/* Platinum */}
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-sans font-medium text-slate-700 dark:text-zinc-300">
                    <Sparkles className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Platinum (XPT/USD)</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">$1,012.40</div>
                    <div className="text-[11px] text-rose-600 font-bold">-0.10%</div>
                  </div>
                </div>

                {/* Palladium */}
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-sans font-medium text-slate-700 dark:text-zinc-300">
                    <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Palladium (XPD/USD)</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">$982.30</div>
                    <div className="text-[11px] text-rose-600 font-bold">-0.25%</div>
                  </div>
                </div>

                {/* USD Index */}
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-sans font-medium text-slate-700 dark:text-zinc-300">
                    <Globe className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>USD Index (DXY)</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">104.35</div>
                    <div className="text-[11px] text-rose-600 font-bold">-0.20%</div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onNavigateToScreen("prices", "/")}
                className="w-full py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700 rounded-xl transition-all cursor-pointer text-center block"
              >
                View More Market Data
              </button>
            </div>

            {/* Widget 2: Gold Calculator (Sidebar Compact Widget) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Gold Calculator
              </h3>

              {/* By Weight / By Price Tabs */}
              <div className="grid grid-cols-2 border-b border-slate-200 dark:border-zinc-800 text-xs font-bold">
                <button
                  onClick={() => setCalcTab("weight")}
                  className={`pb-2.5 border-b-2 text-center cursor-pointer transition-colors ${
                    calcTab === "weight"
                      ? "border-amber-500 text-amber-600 dark:text-amber-400"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  By Weight
                </button>
                <button
                  onClick={() => setCalcTab("price")}
                  className={`pb-2.5 border-b-2 text-center cursor-pointer transition-colors ${
                    calcTab === "price"
                      ? "border-amber-500 text-amber-600 dark:text-amber-400"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  By Price
                </button>
              </div>

              {/* Inputs */}
              <div className="space-y-3">
                {calcTab === "weight" ? (
                  /* --- By Weight Mode --- */
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Weight</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          value={calcWeight === 0 ? "" : calcWeight}
                          onChange={(e) => setCalcWeight(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-10 px-3 text-sm font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                          placeholder="1"
                        />
                        <select
                          value={calcUnit}
                          onChange={(e) => setCalcUnit(e.target.value as WeightUnitType)}
                          className="w-32 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-10 px-2.5 text-xs font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                        >
                          <option value="Gram">Gram</option>
                          <option value="Ounce">Ounce</option>
                          <option value="Tola">Tola</option>
                          <option value="Vori">Vori</option>
                          <option value="Kilogram">Kilogram</option>
                        </select>
                      </div>
                    </div>

                    {/* Purity for Weight mode */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Purity</label>
                        <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <select
                        value={calcPurity}
                        onChange={(e) => setCalcPurity(e.target.value as PurityType)}
                        className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-10 px-3 text-xs font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                      >
                        <option value="24K">24K (999)</option>
                        <option value="22K">22K (916)</option>
                        <option value="21K">21K (875)</option>
                        <option value="18K">18K (750)</option>
                        <option value="14K">14K (585)</option>
                        <option value="Silver">Silver (999)</option>
                      </select>
                    </div>
                  </>
                ) : (
                  /* --- By Price (Budget) Mode --- */
                  <>
                    {/* Row 1: Budget Amount */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                          Price / Budget Amount (USD)
                        </label>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                          ${calcPriceResult.gramRate.toFixed(2)}/g
                        </span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 font-bold font-mono text-sm">
                          $
                        </span>
                        <input
                          type="number"
                          step="any"
                          min="1"
                          value={calcPriceAmount === 0 ? "" : calcPriceAmount}
                          onChange={(e) => setCalcPriceAmount(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-10 pl-7 pr-3 text-sm font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                          placeholder="1000"
                        />
                      </div>
                    </div>

                    {/* Row 2: Calculate Quantity In & Purity in the SAME ROW */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 truncate block">
                          Calculate Quantity In
                        </label>
                        <select
                          value={calcTargetUnit}
                          onChange={(e) => setCalcTargetUnit(e.target.value as WeightUnitType)}
                          className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-10 px-2.5 text-xs font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                        >
                          <option value="Gram">Gram (g)</option>
                          <option value="Tola">Tola</option>
                          <option value="Ounce">Ounce (oz)</option>
                          <option value="Vori">Vori</option>
                          <option value="Kilogram">Kilogram (kg)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Purity</label>
                          <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <select
                          value={calcPurity}
                          onChange={(e) => setCalcPurity(e.target.value as PurityType)}
                          className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl h-10 px-2.5 text-xs font-bold text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                        >
                          <option value="24K">24K (999)</option>
                          <option value="22K">22K (916)</option>
                          <option value="21K">21K (875)</option>
                          <option value="18K">18K (750)</option>
                          <option value="14K">14K (585)</option>
                          <option value="Silver">Silver (999)</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Result Box */}
              {calcTab === "weight" ? (
                /* Weight Mode Result */
                <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3.5 border border-slate-100 dark:border-zinc-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Result</span>
                  <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tracking-tight">
                    ${calcWeightResult.totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                    Total Price in USD ({calcWeight} {calcUnit} • {calcPurity})
                  </div>
                  {/* Quick unit rates preview */}
                  <div className="pt-2 border-t border-slate-200/60 dark:border-zinc-700/50 grid grid-cols-2 gap-1 text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                    <div>1 Gram: <span className="font-bold text-slate-800 dark:text-zinc-200">${calcWeightResult.gramRate.toFixed(2)}</span></div>
                    <div>1 Tola: <span className="font-bold text-slate-800 dark:text-zinc-200">${(calcWeightResult.gramRate * 11.6638).toFixed(2)}</span></div>
                  </div>
                </div>
              ) : (
                /* Price Mode Result: Compact layout matching By Weight size exactly */
                <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3.5 border border-slate-100 dark:border-zinc-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Calculated Quantity</span>
                  <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono tracking-tight">
                    {calcPriceResult.targetQuantity < 0.1 && calcPriceResult.targetQuantity > 0
                      ? calcPriceResult.targetQuantity.toFixed(4)
                      : calcPriceResult.targetQuantity.toFixed(3)}{" "}
                    <span className="text-sm font-sans font-bold text-slate-700 dark:text-zinc-300">
                      {calcPriceResult.targetUnit}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                    For ${calcPriceAmount.toLocaleString("en-US")} USD ({calcPurity})
                  </div>
                  {/* Quick unit rates preview matching By Weight height and layout */}
                  <div className="pt-2 border-t border-slate-200/60 dark:border-zinc-700/50 grid grid-cols-2 gap-1 text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                    <div>Gram: <span className="font-bold text-slate-800 dark:text-zinc-200">{calcPriceResult.breakdown.gram.toFixed(3)}g</span></div>
                    <div>Tola: <span className="font-bold text-slate-800 dark:text-zinc-200">{calcPriceResult.breakdown.tola.toFixed(3)} tola</span></div>
                  </div>
                </div>
              )}

              {/* Calculate / Recalculate Button */}
              <button
                onClick={() => onNavigateToScreen("calculator", "/calculator")}
                className="w-full bg-[#0b1c30] hover:bg-[#142844] dark:bg-amber-500 dark:hover:bg-amber-600 dark:text-zinc-950 text-white font-bold py-2.5 rounded-xl transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5"
              >
                <span>Calculate & Detailed Bill</span>
              </button>
            </div>

            {/* Widget 3: Popular Countries */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Popular Countries
              </h3>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
                {popularCountries.map((countryItem) => (
                  <button
                    key={countryItem.code}
                    onClick={() => onNavigateToScreen(countryItem.screenId, countryItem.path)}
                    className="py-2.5 w-full flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-zinc-800/50 px-1 rounded-lg transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-5 h-3.5 rounded-xs overflow-hidden shadow-2xs shrink-0">
                        <CountryFlag code={countryItem.code} countryName={countryItem.name} size="sm" className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                        {countryItem.name}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {countryItem.price}
                    </span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => onNavigateToScreen("countries", "/countries")}
                className="w-full py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700 rounded-xl transition-all cursor-pointer text-center block"
              >
                View All Countries
              </button>
            </div>

          </div>

        </div>

        {/* Section: Gold Spot Price today (Clean & Professional) */}
        <section 
          id="gold-spot-price-today"
          aria-label="Gold Spot Price today"
          className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 sm:p-6 shadow-xs"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            {/* Header & Context */}
            <div className="max-w-xl space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <CountryFlag code="US" className="w-5 h-3.5 rounded-2xs shadow-2xs inline-block" />
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Gold Spot Price today
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  COMEX LIVE
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed font-normal">
                Follow the gold spot price today in the USA and see how much gold is currently trading for in USD per troy ounce. Gold prices can change throughout the day as global markets move.
              </p>
            </div>

            {/* Professional Financial Spot Quote Card */}
            <div className="bg-slate-50/90 dark:bg-zinc-855/80 border border-slate-200/90 dark:border-zinc-750 rounded-xl p-3.5 sm:p-4 shrink-0 shadow-2xs">
              <div className="flex items-center divide-x divide-slate-200 dark:divide-zinc-750">
                {/* 1 Troy Ounce (Primary Global Standard) */}
                <div className="pr-4 sm:pr-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Spot Gold (1 oz)
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold font-mono px-1.5 py-0.5 rounded ${
                      activeRates.isUp
                        ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15"
                        : "text-rose-600 dark:text-rose-400 bg-rose-500/10 dark:bg-rose-500/15"
                    }`}>
                      <span>{activeRates.isUp ? "▲" : "▼"}</span> {activeRates.changePct}
                    </span>
                  </div>
                  
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-950 dark:text-white tracking-tight">
                      ${spotGoldOunce.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 dark:text-zinc-500">
                      USD
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                    <span className={`font-medium ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {activeRates.isUp ? "+" : "-"}${spotGoldOunceChange.toFixed(2)} today
                    </span>
                    <span>•</span>
                    <span>31.103g</span>
                  </div>
                </div>

                {/* 1 Gram 24K (Retail Standard) */}
                <div className="pl-4 sm:pl-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Per Gram (24K)
                    </span>
                    <span className={`text-[10px] font-semibold font-mono ${
                      activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}>
                      {activeRates.isUp ? "+" : "-"}${spotGoldGramChange.toFixed(2)} {activeRates.isUp ? "▲" : "▼"}
                    </span>
                  </div>
                  
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-950 dark:text-white tracking-tight">
                      ${activeRates["24k"].toFixed(2)}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 dark:text-zinc-500">
                      USD
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                    <span>99.9% Pure</span>
                    <span>•</span>
                    <span>Spot Ask</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom 3-Card Row: About, News, FAQ */}
        <section aria-label="Country Information and Resources" className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start pt-2">
          
          {/* Card 1: Gold Price Data Source */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                Gold Price Data Source
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                GoldMonitor provides regularly updated gold price information for the United States. Prices are based on the stated market/source and are displayed in US Dollars (USD). Prices may change throughout the trading day.
              </p>
            </div>

            {/* Source Details & Status Metadata */}
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800/60">
                <span className="text-slate-500 dark:text-zinc-400 text-[11px] font-medium">Source:</span>
                <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono text-[11px]">GoldMonitor Reference Spot (USD)</span>
              </div>
              <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800/60">
                <span className="text-slate-500 dark:text-zinc-400 text-[11px] font-medium">Last Updated:</span>
                <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono text-[11px]">{usSyncedTimestamp || "Timestamp unavailable"}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800/60">
                <span className="text-slate-500 dark:text-zinc-400 text-[11px] font-medium">Currency:</span>
                <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono text-[11px]">USD</span>
              </div>
              <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800/60">
                <span className="text-slate-500 dark:text-zinc-400 text-[11px] font-medium">Data Status:</span>
                <span className={`inline-flex items-center gap-1.5 font-bold text-[11px] ${isSyncedRate ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                  {isSyncedRate ? "Synced Spot Rate" : "Reference Rate"}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Latest Gold News */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>🇺🇸</span>
                <span>Latest USA Gold News</span>
              </h3>
              <button
                onClick={() => onNavigateToScreen("news", "/news")}
                className="text-xs font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 transition-colors cursor-pointer"
              >
                View All
              </button>
            </div>

            {latestNews.length === 0 ? (
              <div className="py-8 text-center text-slate-400 dark:text-zinc-500 text-xs">
                <p className="font-semibold text-slate-700 dark:text-zinc-300 mb-1">No gold news published yet for United States</p>
                <p>Articles published targeting USA will appear here automatically.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {latestNews.map((newsItem) => {
                  const articleSlug = newsItem.slug || newsItem.id;
                  const targetUrl = `/news/${articleSlug}`;
                  return (
                    <a
                      key={newsItem.id}
                      href={targetUrl}
                      onClick={(e) => {
                        if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          onNavigateToScreen("news", targetUrl);
                        }
                      }}
                      className="py-2.5 flex items-center gap-3 cursor-pointer group hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 px-1 rounded-lg transition-colors block"
                    >
                      <img
                        src={newsItem.imageUrl || "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=300&q=80"}
                        alt={newsItem.imageAlt || newsItem.title}
                        referrerPolicy="no-referrer"
                        className="w-14 h-12 rounded-lg object-cover shrink-0 shadow-2xs group-hover:scale-105 transition-transform"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                          {newsItem.title}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                          <span>{newsItem.date}</span>
                          {newsItem.readTime && (
                            <>
                              <span>•</span>
                              <span>{newsItem.readTime}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 3: FAQ */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                FAQ
              </h3>
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === null ? 0 : null)}
                className="text-xs font-bold text-slate-500 hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400 transition-colors cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx} className="py-2">
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between text-left font-semibold text-slate-800 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer gap-2"
                    >
                      <span className="pr-1 leading-snug">{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </section>

        {/* Footnote Bar */}
        <footer className="pt-2 pb-6 border-t border-slate-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-zinc-500">
          <span>Source: LBMA, COMEX, Reuters</span>
          <span>* Prices are updated in real-time. Prices may vary slightly based on market conditions and dealer rates.</span>
        </footer>

      </main>

      {/* Existing Global Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
