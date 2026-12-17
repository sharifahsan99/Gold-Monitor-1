import React, { useState, useEffect, useMemo } from "react";
import { 
  ArrowUp, 
  ArrowDown, 
  Coins, 
  TrendingUp, 
  TrendingDown,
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
  Building2,
  HelpCircle,
  BarChart3,
  Calendar,
  X,
  Landmark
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
  IndiaGoldSyncData,
  getStoredBangladeshRates,
  subscribeToGoldPriceUpdates,
  BangladeshGoldSyncData
} from "../lib/goldPriceSync";
import {
  getStoredCountryHistoryLog,
  subscribeToCountryHistoryLog,
  getCountryGoldChartDataPoints,
  getCountry30DayHistoryRows,
  getCountryPerformanceBenchmarks,
  buildSmoothSvgPath,
  buildSmoothAreaPath,
  CountryHistoryLogMap,
} from "../lib/usChartHistory";
import { 
  fetchNewsArticlesFromApi, 
  getLocalNewsArticles, 
  subscribeNewsUpdates, 
  NewsArticleItem 
} from "../lib/newsStore";
import { COUNTRY_SEO_CONFIGS, CountrySEOConfig } from "../data/countrySEOData";
import { SUPPORTED_COUNTRY_GEO_MAP, CountryGeoConfig } from "../lib/geoRouter";
import { getDynamicCountryFaqs } from "../lib/countryFaqGenerator";
import USGoldPricePage from "./USGoldPricePage";
import CountryHighlightsContent from "./CountryHighlightsContent";

interface CountryGoldPricePageProps {
  countryCode: string; // e.g. "AE", "SA", "GB", "CA", "AU", "SG", "BD", "IN", "US", etc.
  onNavigateToScreen: (screenId: string, specificPath?: string) => void;
}

type PurityType = "24K" | "22K" | "21K" | "18K" | "14K" | "Silver";
type WeightUnitType = "Gram" | "Ounce" | "Tola" | "Vori" | "Kilogram";

const UNIT_CONVERSIONS_TO_GRAM: Record<WeightUnitType, number> = {
  "Gram": 1.0,
  "Ounce": 31.1034768, // Standard International Troy Ounce
  "Tola": 11.6638038,
  "Vori": 11.6638038,
  "Kilogram": 1000.0,
};

export default function CountryGoldPricePage({ countryCode, onNavigateToScreen }: CountryGoldPricePageProps) {
  // If USA is requested, use the dedicated USGoldPricePage component
  if (countryCode?.toUpperCase() === "US" || countryCode?.toUpperCase() === "USA") {
    return <USGoldPricePage onNavigateToScreen={onNavigateToScreen} />;
  }

  return <StandardCountryGoldPricePage countryCode={countryCode} onNavigateToScreen={onNavigateToScreen} />;
}

function StandardCountryGoldPricePage({ countryCode, onNavigateToScreen }: CountryGoldPricePageProps) {
  // Normalized country code
  const code = (countryCode || "AE").toUpperCase();
  
  // Country SEO metadata configuration
  const config: CountrySEOConfig = useMemo(() => {
    return COUNTRY_SEO_CONFIGS[code] || {
      code,
      name: code,
      slug: `${code.toLowerCase()}-gold-price`,
      title: `Gold Price in ${code} Today - Live 24K, 22K Rates`,
      canonicalUrl: `https://goldmonitor.org/${code.toLowerCase()}-gold-price`,
      flag: "🌐",
      currencyCode: "USD",
      currencySymbol: "$",
      timeZone: "UTC",
      timeZoneLabel: "UTC",
      rates: { "24k": 119.64, "22k": 109.67, "21k": 104.69, "18k": 89.73, silver: 1.32, changePct: "+0.27%", isUp: true },
      hasCities: false,
      metaDescription: `Live gold prices in ${code} today per gram, ounce, and tola.`,
      marketInfo: {
        exchange: "National Gold & Commodities Exchange",
        taxNotes: "Standard local duties and VAT rules apply.",
        hallmark: "Official government hallmarking standards apply.",
        overviewText: `Live retail and wholesale gold prices in ${code}.`
      },
      faqs: []
    };
  }, [code]);

  const geoConfig: CountryGeoConfig | undefined = SUPPORTED_COUNTRY_GEO_MAP[code];

  // Currency symbols & codes
  const currencyCode = config.currencyCode || geoConfig?.currency || "USD";
  const currencySymbol = config.currencySymbol || geoConfig?.symbol || "$";
  const countryName = config.name || geoConfig?.name || code;

  // Live Central Global Rates, India Rates, Bangladesh Rates & Country History Log
  const [globalRatesMap, setGlobalRatesMap] = useState<GlobalCountryRatesMap>(() => getStoredGlobalCountryRates());
  const [indiaRates, setIndiaRates] = useState<IndiaGoldSyncData>(() => getStoredIndiaRates());
  const [bangladeshRates, setBangladeshRates] = useState<BangladeshGoldSyncData>(() => getStoredBangladeshRates());
  const [countryHistoryLog, setCountryHistoryLog] = useState<CountryHistoryLogMap>(() => getStoredCountryHistoryLog());

  // Live News State
  const [countryNewsList, setCountryNewsList] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleItem | null>(null);

  // Time & Status
  const [localTime, setLocalTime] = useState<string>("");
  const [currentDateStr, setCurrentDateStr] = useState<string>("");

  // Chart Controls & Interactive Hover State
  const [chartKarat, setChartKarat] = useState<"24k" | "22k" | "21k" | "18k" | "silver">(() => (code === "BD" ? "22k" : "24k"));
  const [chartUnit, setChartUnit] = useState<"Gram" | "Oz" | "Vori" | "Tola" | "KG">("Gram");
  const [activeTimeframe, setActiveTimeframe] = useState<string>("1 YEAR");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Table Unit Toggle Filter (supports international GRAM/OUNCE/KG/TOLA + BD VHORI/AANA)
  const [tableUnit, setTableUnit] = useState<string>(() => (code === "BD" ? "VHORI" : "GRAM"));

  // History Expand State
  const [showAllHistory, setShowAllHistory] = useState(false);

  // Market Summary More Modal State
  const [showMarketModal, setShowMarketModal] = useState(false);

  // Calculator State
  const [calcTab, setCalcTab] = useState<"weight" | "price">("weight");
  const [calcWeight, setCalcWeight] = useState<number>(1);
  const [calcUnit, setCalcUnit] = useState<WeightUnitType>("Gram");
  const [calcPurity, setCalcPurity] = useState<PurityType>(() => (code === "BD" ? "22K" : "24K"));
  const [calcPriceAmount, setCalcPriceAmount] = useState<number>(1000);
  const [calcTargetUnit, setCalcTargetUnit] = useState<WeightUnitType>("Gram");

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // India Gold Price Highlights Expand/Collapse state
  const [isHighlightsExpanded, setIsHighlightsExpanded] = useState(false);

  // Share & Favorite button states
  const [isCopied, setIsCopied] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  // Keep Bangladesh free of 24K selection when navigating between country routes
  useEffect(() => {
    if (code === "BD") {
      setChartKarat((prev) => (prev === "24k" ? "22k" : prev));
      setCalcPurity((prev) => (prev === "24K" ? "22K" : prev));
      setTableUnit((prev) => (prev === "GRAM" ? "VHORI" : prev));
    }
  }, [code]);

  // Auto-sync rates, per-country history log, and news on mount
  useEffect(() => {
    window.scrollTo(0, 0);

    const fresh = fetchAndSyncGlobalCountryRates();
    setGlobalRatesMap(fresh);
    fetchGlobalCountryRatesFromApi()
      .then((apiRates) => {
        setGlobalRatesMap(apiRates);
        setCountryHistoryLog(getStoredCountryHistoryLog());
      })
      .catch(() => {});

    const unsubscribeRates = subscribeToGlobalCountryRates((updated) => {
      setGlobalRatesMap(updated);
    });

    const unsubscribeHistoryLog = subscribeToCountryHistoryLog((logMap) => {
      setCountryHistoryLog(logMap);
    });

    const unsubscribeIndia = subscribeToIndiaGoldPriceUpdates((updated) => {
      setIndiaRates(updated);
    });

    const unsubscribeBD = subscribeToGoldPriceUpdates((updated) => {
      setBangladeshRates(updated);
    });

    // Cross-tab and admin update listener
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || e.key === "goldmonitor_global_country_rates_v4") {
        setGlobalRatesMap(getStoredGlobalCountryRates());
      }
      if (!e.key || e.key === "goldmonitor_country_history_log_v1" || e.key === "goldmonitor_us_history_log_v1") {
        setCountryHistoryLog(getStoredCountryHistoryLog());
      }
      if (!e.key || e.key === "goldmonitor_india_rates_v4") {
        setIndiaRates(getStoredIndiaRates());
      }
      if (!e.key || e.key === "goldmonitor_bd_sync_rates_v10") {
        setBangladeshRates(getStoredBangladeshRates());
      }
    };
    window.addEventListener("storage", handleStorageChange);

    const handleFocus = () => {
      setGlobalRatesMap(getStoredGlobalCountryRates());
      setCountryHistoryLog(getStoredCountryHistoryLog());
      setIndiaRates(getStoredIndiaRates());
      setBangladeshRates(getStoredBangladeshRates());
    };
    window.addEventListener("focus", handleFocus);

    fetchNewsArticlesFromApi().then((data) => {
      if (data && data.length > 0) setCountryNewsList(data);
    });
    const unsubscribeNews = subscribeNewsUpdates((updated) => {
      setCountryNewsList(updated);
    });

    // Dynamic Local Time calculation in the target country's timezone
    const updateTime = () => {
      try {
        const tz = config.timeZone || "UTC";
        const now = new Date();
        const timeStr = now.toLocaleTimeString("en-US", {
          timeZone: tz,
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        setLocalTime(`${timeStr} ${config.timeZoneLabel || ""}`);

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

    return () => {
      unsubscribeRates();
      unsubscribeHistoryLog();
      unsubscribeIndia();
      unsubscribeBD();
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
      unsubscribeNews();
      clearInterval(timer);
    };
  }, [config.timeZone, config.timeZoneLabel]);

  // Dynamic Popular Countries list synced with central store & admin overrides
  const popularCountries = useMemo(() => {
    const list = [
      { name: "United States", code: "US", screenId: "usa", path: "/us-gold-price", fallbackSymbol: "$", fallbackRate: 139.13 },
      { name: "United Arab Emirates", code: "AE", screenId: "uae", path: "/uae-gold-price", fallbackSymbol: "AED ", fallbackRate: 511.0 },
      { name: "Saudi Arabia", code: "SA", screenId: "saudi_arabia", path: "/saudi-arabia-gold-price", fallbackSymbol: "SAR ", fallbackRate: 521.8 },
      { name: "United Kingdom", code: "GB", screenId: "uk", path: "/united-kingdom-gold-price", fallbackSymbol: "£", fallbackRate: 108.4 },
      { name: "Canada", code: "CA", screenId: "canada", path: "/canada-gold-price", fallbackSymbol: "CAD $", fallbackRate: 191.2 },
      { name: "Australia", code: "AU", screenId: "australia", path: "/australia-gold-price", fallbackSymbol: "A$", fallbackRate: 215.3 },
      { name: "Singapore", code: "SG", screenId: "singapore", path: "/singapore-gold-price", fallbackSymbol: "S$", fallbackRate: 186.5 },
      { name: "India", code: "IN", screenId: "india", path: "/india-gold-price", fallbackSymbol: "₹", fallbackRate: 7850 },
      { name: "Bangladesh", code: "BD", screenId: "bangladesh", path: "/bangladesh-gold-price", fallbackSymbol: "৳", fallbackRate: 14380 },
    ];

    return list.map((item) => {
      const detail = globalRatesMap[item.code];
      let rate = item.fallbackRate;
      let symbol = item.fallbackSymbol;

      if (item.code === "IN") {
        rate = detail?.rates?.["24k"] || indiaRates?.rates?.["24k"]?.pricePerGram || item.fallbackRate;
        symbol = detail?.currencySymbol || item.fallbackSymbol;
      } else if (item.code === "BD") {
        rate = detail?.rates?.["22k"] || bangladeshRates?.rates?.["22k"]?.pricePerGram || item.fallbackRate;
        symbol = detail?.currencySymbol || item.fallbackSymbol;
      } else if (detail?.rates && typeof detail.rates["24k"] === "number" && detail.rates["24k"] > 0) {
        rate = detail.rates["24k"];
        symbol = detail.currencySymbol || item.fallbackSymbol;
      }

      const formattedPrice = `${symbol}${rate.toLocaleString(undefined, {
        minimumFractionDigits: rate >= 1000 ? 0 : 2,
        maximumFractionDigits: 2,
      })}`;

      return {
        ...item,
        currentPrice: formattedPrice,
        isUp: detail?.rates?.isUp ?? true,
        changePct: detail?.rates?.changePct || "+0.35%",
      };
    });
  }, [globalRatesMap, indiaRates, bangladeshRates]);

  // Compute live active rates for target country directly from central ledger
  const syncedDetail = globalRatesMap[code];
  const activeRates = useMemo(() => {
    let raw24k = typeof syncedDetail?.rates?.["24k"] === "number" && syncedDetail.rates["24k"] > 0
      ? syncedDetail.rates["24k"]
      : (config.rates["24k"] || 139.13);

    // Specific integration for India & Bangladesh if synced store is newer or active
    if (code === "IN" && !(typeof syncedDetail?.rates?.["24k"] === "number" && syncedDetail.rates["24k"] > 0) && indiaRates?.rates?.["24k"]?.pricePerGram) {
      raw24k = indiaRates.rates["24k"].pricePerGram;
    } else if (code === "BD" && !(typeof syncedDetail?.rates?.["22k"] === "number" && syncedDetail.rates["22k"] > 0) && bangladeshRates?.rates?.["22k"]?.pricePerGram) {
      raw24k = bangladeshRates.rates["22k"].pricePerGram * (24 / 22);
    }

    const rawSilver = typeof syncedDetail?.rates?.silver === "number" && syncedDetail.rates.silver > 0
      ? syncedDetail.rates.silver
      : (config.rates.silver || parseFloat((raw24k * 0.011).toFixed(2)));

    const changePct = syncedDetail?.rates?.changePct || config.rates.changePct || "+0.32%";
    const isUp = syncedDetail?.rates?.isUp !== undefined ? syncedDetail.rates.isUp : (config.rates.isUp ?? true);

    return {
      "24k": raw24k,
      "22k": typeof syncedDetail?.rates?.["22k"] === "number" && syncedDetail.rates["22k"] > 0
        ? syncedDetail.rates["22k"]
        : parseFloat((raw24k * (22 / 24)).toFixed(2)),
      "21k": typeof syncedDetail?.rates?.["21k"] === "number" && syncedDetail.rates["21k"] > 0
        ? syncedDetail.rates["21k"]
        : parseFloat((raw24k * (21 / 24)).toFixed(2)),
      "18k": typeof syncedDetail?.rates?.["18k"] === "number" && syncedDetail.rates["18k"] > 0
        ? syncedDetail.rates["18k"]
        : parseFloat((raw24k * (18 / 24)).toFixed(2)),
      "14k": parseFloat((raw24k * (14 / 24)).toFixed(2)),
      "10k": parseFloat((raw24k * (10 / 24)).toFixed(2)),
      "6k": parseFloat((raw24k * (6 / 24)).toFixed(2)),
      silver: rawSilver,
      changePct,
      isUp,
    };
  }, [syncedDetail, config.rates, code, indiaRates, bangladeshRates]);

  // Currency Formatter Helper
  const formatVal = (val: number, forceDecimals?: number) => {
    const decimals = forceDecimals !== undefined 
      ? forceDecimals 
      : (code === "BD" ? 0 : (val >= 1000 ? (val % 1 === 0 ? 0 : 2) : 2));
    return val.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const displayPrice = (val: number, forceDecimals?: number) => {
    return `${currencySymbol}${formatVal(val, forceDecimals)}`;
  };

  // Standard International Troy Ounce = 31.1034768 grams
  const spotGoldOunce = activeRates["24k"] * 31.1034768;
  const goldFuturesOunce = spotGoldOunce * 1.0031;
  const spotSilverOunce = activeRates.silver * 31.1034768;

  // Dynamic percentage and currency movements
  const pctNum = Math.abs(parseFloat(activeRates.changePct.replace(/[^0-9.-]/g, "")) || 0.32);
  const spotGoldOunceChange = spotGoldOunce * (pctNum / 100);

  // Dynamic yesterday rate for India highlights & market summaries
  const yesterdayOunceRate = activeRates.isUp
    ? Math.max(0, spotGoldOunce - spotGoldOunceChange)
    : (spotGoldOunce + spotGoldOunceChange);

  // Dynamic live date formatted in local timezone for highlights
  const localDateFormatted = useMemo(() => {
    const tzMap: Record<string, string> = {
      IN: "Asia/Kolkata",
      BD: "Asia/Dhaka",
      AE: "Asia/Dubai",
      US: "America/New_York",
      SA: "Asia/Riyadh",
      PK: "Asia/Karachi",
      GB: "Europe/London",
      CA: "America/Toronto",
    };
    const timeZone = tzMap[code] || config.timeZone || "UTC";
    try {
      const now = new Date();
      return now.toLocaleDateString("en-GB", {
        timeZone,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      const now = new Date();
      return now.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  }, [code]);

  // Derived local weight measurements for UAE, BD, etc.
  const spotTola24k = activeRates["24k"] * 11.6638038;
  const spotTola22k = activeRates["22k"] * 11.6638038;
  const spotVori24k = activeRates["24k"] * 11.664;
  const spotVori22k = activeRates["22k"] * 11.664;
  const spotVori21k = activeRates["21k"] * 11.664;
  const spotVori18k = activeRates["18k"] * 11.664;

  // Dynamic live date formatted in IST for India highlights
  const indiaDateFormatted = localDateFormatted;

  // Dynamic Gold Performance table data derived directly from the live chart reports & history log
  const countryGoldPerformance = useMemo(() => {
    const currentDisplayPrice = code === "BD"
      ? (spotVori22k > 0 ? spotVori22k : activeRates["22k"] * 11.6638038)
      : (spotGoldOunce > 0 ? spotGoldOunce : activeRates["24k"] * 31.1034768);

    return getCountryPerformanceBenchmarks({
      countryCode: code,
      displayUnitPrice: currentDisplayPrice,
      live24k: activeRates["24k"],
      isTodayUp: activeRates.isUp,
      todayPctAbs: pctNum || 0.25,
      decimals: code === "BD" ? 0 : 2,
    });
  }, [code, spotGoldOunce, spotVori22k, activeRates, pctNum, countryHistoryLog]);

  // Backward compatibility alias
  const indiaGoldPerformance = countryGoldPerformance;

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
    : Number(code === "BD" ? activeRates["22k"] : activeRates["24k"]);

  // High-density smooth chart points matched to USA chart engine, country baseline, & daily manual price logs
  const chartData = useMemo(() => {
    return getCountryGoldChartDataPoints({
      countryCode: code,
      timeframe: activeTimeframe,
      live24k: activeRates["24k"],
      activeGramRate: activeCardGramRate,
      unitMult: getHeroMult(chartUnit),
    });
  }, [code, activeTimeframe, activeRates, activeCardGramRate, chartUnit, countryHistoryLog]);

  const activeHoverPoint = hoverIndex !== null && chartData[hoverIndex] ? chartData[hoverIndex] : chartData[chartData.length - 1];

  // Dynamic Y-axis min/max calculation matching USA chart tight framing
  const rawIndices = chartData.map((d) => d.rawIndex);
  const minRaw = Math.min(...rawIndices);
  const maxRaw = Math.max(...rawIndices);
  const rawSpan = Math.max(0.01, maxRaw - minRaw);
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

  // 5 evenly spaced Y-axis ticks across the actual data range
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

  // Dynamic 30-day History Rows synced 1-to-1 with 30-Day chart & persistent per-country history log
  const historyRows = useMemo(() => {
    return getCountry30DayHistoryRows(code, activeRates["24k"], {
      "22k": activeRates["22k"],
      "21k": activeRates["21k"],
      "18k": activeRates["18k"],
      silver: activeRates.silver,
    });
  }, [code, activeRates, countryHistoryLog]);

  const displayedHistoryRows = showAllHistory ? historyRows : historyRows.slice(0, 5);

  // Dynamic Calculator Results for both Weight Mode and Price Mode
  const calcPurityGramRate = useMemo(() => {
    if (calcPurity === "22K") return activeRates["22k"];
    if (calcPurity === "21K") return activeRates["21k"];
    if (calcPurity === "18K") return activeRates["18k"];
    if (calcPurity === "14K") return activeRates["14k"];
    if (calcPurity === "Silver") return activeRates.silver;
    return code === "BD" ? activeRates["22k"] : activeRates["24k"];
  }, [calcPurity, activeRates, code]);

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

  // Latest news items strictly filtered for target country selected during publishing
  const latestNews = useMemo(() => {
    const published = countryNewsList.filter((art) => !art.status || art.status === "published");
    const upperCode = (code || "").toUpperCase();
    const upperName = (countryName || "").toUpperCase();

    const targetNews = published.filter((art) => {
      const targetCodes = (art.targetCountries || (art.targetCountry ? [art.targetCountry] : [])).map((c) => (c || "").toUpperCase());
      const region = (art.region || "").toUpperCase();
      return (
        targetCodes.includes(upperCode) ||
        targetCodes.includes(upperName) ||
        region === upperCode ||
        region === upperName
      );
    });

    return targetNews.slice(0, 4);
  }, [countryNewsList, code, countryName]);

  // Expert Country-Specific Dynamic FAQs for Search Engines
  const dynamicFaqs = useMemo(() => {
    return getDynamicCountryFaqs(
      config.code,
      config.name,
      config.currencyCode,
      config.currencySymbol,
      config.timeZone,
      activeRates
    );
  }, [config.code, config.name, config.currencyCode, config.currencySymbol, config.timeZone, activeRates]);

  // JSON-LD Structured Data for Google Rich Results
  const jsonLdData = useMemo(() => {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "FinancialProduct",
          "name": `Gold Price in ${countryName}`,
          "description": `Current live retail and spot gold prices in ${countryName} per gram, ounce and tola in ${currencyCode}.`,
          "provider": {
            "@type": "FinancialService",
            "name": config.marketInfo.exchange || "GoldMonitor Bullion Index",
            "url": "https://goldmonitor.org"
          },
          "offers": {
            "@type": "AggregateOffer",
            "priceCurrency": currencyCode,
            "lowPrice": ((code === "BD" ? activeRates["22k"] : activeRates["24k"]) * 0.99).toFixed(2),
            "highPrice": ((code === "BD" ? activeRates["22k"] : activeRates["24k"]) * 1.01).toFixed(2),
            "offerCount": code === "BD" ? "5" : "6",
            "price": (code === "BD" ? activeRates["22k"] : activeRates["24k"]).toFixed(2),
            "validFrom": new Date().toISOString().split("T")[0]
          }
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "https://goldmonitor.org/"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "Countries",
              "item": "https://goldmonitor.org/countries"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": countryName,
              "item": config.canonicalUrl || `https://goldmonitor.org/${config.slug || `${code.toLowerCase()}-gold-price`}`
            }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": dynamicFaqs.map((faq) => ({
            "@type": "Question",
            "name": faq.question,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": faq.answer
            }
          }))
        }
      ]
    };
  }, [countryName, currencyCode, activeRates, config, code, dynamicFaqs]);

  return (
    <div className="bg-[#f8f9fc] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 min-h-screen transition-colors duration-200">
      {/* Dynamic SEO JSON-LD injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData).replace(/</g, "\\u003c") }}
      />

      {/* Header Navbar */}
      <HeaderNavbar activeScreen={geoConfig?.screenId || "countries"} onNavigateToScreen={onNavigateToScreen} />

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
          <span className="text-[#0b1c30] dark:text-white font-bold">{countryName}</span>
        </nav>

        {/* Page Title Header with Flag and Action Buttons */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-7 sm:w-11 sm:h-8 rounded-md overflow-hidden shadow-xs border border-slate-200 dark:border-zinc-700 shrink-0">
                <CountryFlag code={code} countryName={countryName} size="lg" className="w-full h-full object-cover" />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base xs:text-lg sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                  {code === "BD"
                    ? "Gold Price in Bangladesh Today (আজকের স্বর্ণের দাম ও সোনার দাম)"
                    : code === "IN"
                    ? "Gold Price in India Today (आज सोने का रेट)"
                    : code === "AE"
                    ? "Gold Price in Dubai & UAE Today"
                    : `Gold Price in ${countryName} Today`}
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 rounded-full font-mono uppercase">
                  {currencyCode}
                </span>
                {code === "BD" && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 rounded-full">
                    BAJUS বাজুস রেট
                  </span>
                )}
                {code === "IN" && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 rounded-full">
                    IBJA 916 Hallmark
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons: Share & Add to Favorites */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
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

          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 max-w-4xl leading-relaxed">
            {code === "BD"
              ? "বাংলাদেশে আজকের স্বর্ণের দাম ও সোনার লাইভ বাজার দর (Gold Price in Bangladesh Today)। বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) নির্ধারিত ২২ ক্যারেট স্বর্ণের দাম (22 Carat / 22K Gold Price), ২১ ও ১৮ ক্যারেট এবং সনাতন পদ্ধতির সোনার সর্বশেষ ভরি ও গ্রাম প্রতি অফিসিয়াল রেট ও লাইভ চার্ট।"
              : code === "IN"
              ? "Check today's live gold rate in India (आज सोने का रेट - sone ka bhav). Real-time 24K, 22K (916 hallmark), and 20 carat gold prices per gram, 10g, and 1kg with 3% GST and MCX bullion rates."
              : code === "AE"
              ? "Dubai is called the City of Gold and the price of gold can move during the day with the movement in the international market. Check today’s gold rate in Dubai including the latest 22K and 24K prices in UAE dirham."
              : `Live gold prices in ${countryName}, including 24K, 22K, 21K and 18K gold prices per gram, ounce and tola in ${currencyCode} (${currencySymbol}).`}
          </p>
        </div>

        {/* Top Spot Rates Row (5 cards for BD without 24K, 6 cards for other countries) */}
        <section
          aria-label="Current Spot Rates by Karat"
          className={`grid grid-cols-2 sm:grid-cols-3 ${code === "BD" ? "lg:grid-cols-5" : "lg:grid-cols-6"} gap-3.5 sm:gap-4`}
        >
          
          {/* Card 1: 24K Gold (Hidden on Bangladesh page per BAJUS standard) */}
          {code !== "BD" && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                <div className="flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" />
                  <span>{code === "IN" ? "24K (999 Pure)" : "24K Gold"}</span>
                </div>
              </div>
              <div className="my-2.5">
                <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono truncate">
                  {displayPrice(activeRates["24k"])}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                  Per Gram
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                <span className="text-[10px]">{activeRates.isUp ? "▲" : "▼"}</span>
                <span>{activeRates.changePct}</span>
              </div>
            </div>
          )}

          {/* Card 2: 22K Gold */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" />
                <span>{code === "BD" ? "২২ ক্যারেট" : code === "IN" ? "22K (916 Hallmark)" : "22K Gold"}</span>
              </div>
            </div>
            <div className="my-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono truncate">
                {code === "BD"
                  ? displayPrice(activeRates["22k"] * 11.6638038, 0)
                  : displayPrice(activeRates["22k"])}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                {code === "BD" ? "প্রতি ভরি" : "Per Gram"}
              </div>
            </div>
            <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              <span className="text-[10px]">{activeRates.isUp ? "▲" : "▼"}</span>
              <span>{activeRates.changePct}</span>
            </div>
          </div>

          {/* Card 3: 21K Gold */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" />
                <span>{code === "BD" ? "২১ ক্যারেট" : code === "IN" ? "18K (750 Hallmark)" : "21K Gold"}</span>
              </div>
            </div>
            <div className="my-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono truncate">
                {code === "BD"
                  ? displayPrice(activeRates["21k"] * 11.6638038, 0)
                  : displayPrice(code === "IN" ? activeRates["18k"] : activeRates["21k"])}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                {code === "BD" ? "প্রতি ভরি" : "Per Gram"}
              </div>
            </div>
            <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              <span className="text-[10px]">{activeRates.isUp ? "▲" : "▼"}</span>
              <span>{activeRates.changePct}</span>
            </div>
          </div>

          {/* Card 4: 18K Gold */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" />
                <span>{code === "BD" ? "১৮ ক্যারেট" : code === "IN" ? "14K (585 Purity)" : "18K Gold"}</span>
              </div>
            </div>
            <div className="my-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono truncate">
                {code === "BD"
                  ? displayPrice(activeRates["18k"] * 11.6638038, 0)
                  : displayPrice(code === "IN" ? activeRates["14k"] : activeRates["18k"])}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                {code === "BD" ? "প্রতি ভরি" : "Per Gram"}
              </div>
            </div>
            <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              <span className="text-[10px]">{activeRates.isUp ? "▲" : "▼"}</span>
              <span>{activeRates.changePct}</span>
            </div>
          </div>

          {/* Card 5: Traditional / Sovereign */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" />
                <span>{code === "BD" ? "সনাতন পদ্ধতি" : code === "IN" ? "1 Sovereign (8g)" : "14K Gold"}</span>
              </div>
            </div>
            <div className="my-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono truncate">
                {code === "BD"
                  ? displayPrice(activeRates["14k"] * 11.6638038, 0)
                  : displayPrice(code === "IN" ? activeRates["22k"] * 8 : activeRates["14k"])}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                {code === "BD" 
                  ? "প্রতি ভরি" 
                  : code === "IN"
                  ? "Per Sovereign"
                  : "Per Gram"}
              </div>
            </div>
            <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              <span className="text-[10px]">{activeRates.isUp ? "▲" : "▼"}</span>
              <span>{activeRates.changePct}</span>
            </div>
          </div>

          {/* Card 6: Silver */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>{code === "BD" ? "রূপা" : code === "IN" ? "Silver (चांदी)" : "Silver"}</span>
              </div>
            </div>
            <div className="my-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono truncate">
                {code === "BD"
                  ? displayPrice(activeRates.silver * 11.6638038, 0)
                  : displayPrice(activeRates.silver)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                {code === "BD" 
                  ? "প্রতি ভরি" 
                  : code === "IN"
                  ? "Per Gram"
                  : "Per Ounce"}
              </div>
            </div>
            <div className={`flex items-center gap-1 text-xs font-semibold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              <span className="text-[10px]">{activeRates.isUp ? "▲" : "▼"}</span>
              <span>{activeRates.changePct}</span>
            </div>
          </div>

        </section>

        {/* Main 2-Column Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: Table + Chart + History (8 Cols) */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            
            {/* Box 1: Gold Price in [Country Name] Table (Theme Matched & Mobile-Optimized No-Scroll) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-2.5 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
              
              {/* Header Title & Status */}
              <div className="space-y-1.5 pb-1 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                      {code === "BD"
                        ? "আজকের সোনার দাম ও স্বর্ণের বাজার দর - (Gold Price in Bangladesh Today)"
                        : code === "IN"
                        ? "Gold Price in India (INR)"
                        : code === "AE"
                        ? "Today Gold Rate in Uae/Dubai"
                        : `Gold Price in ${countryName} (${currencyCode})`}
                    </h2>
                    <span className="px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      LIVE
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium">
                    Updated: {currentDateStr} {localTime}
                  </div>
                </div>

                {code === "AE" && (
                  <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-400 leading-relaxed font-normal pt-0.5">
                    Check the latest Dubai gold rate today for 24K, 22K, 21K and 18K gold. Rates are shown in UAE dirhams and updated as new market prices become available.
                  </p>
                )}
              </div>

              {/* 4 Unit Tabs Bar with Local Units (e.g. Vhori/Aana for BD, GRAM/OUNCE/KG/TOLA for all others) */}
              {(() => {
                const availableUnits = code === "BD" 
                  ? [
                      { id: "VHORI", label: "VHORI (ভরি)", mult: 11.6638038, headerLabel: `ভরি/${currencyCode}` },
                      { id: "GRAM", label: "GRAM (গ্রাম)", mult: 1, headerLabel: `গ্রাম/${currencyCode}` },
                      { id: "AANA", label: "AANA (আনা)", mult: 11.6638038 / 16, headerLabel: `আনা/${currencyCode}` },
                      { id: "OUNCE", label: "OUNCE (আউন্স)", mult: 31.1034768, headerLabel: `Ounce/${currencyCode}` },
                    ]
                  : [
                      { id: "GRAM", label: "GRAM", mult: 1, headerLabel: `Gram/${currencyCode}` },
                      { id: "OUNCE", label: "OUNCE", mult: 31.1034768, headerLabel: `Ounce/${currencyCode}` },
                      { id: "KILOGRAM", label: "KILOGRAM", mult: 1000, headerLabel: `Kilo/${currencyCode}` },
                      { id: "TOLA", label: "TOLA", mult: 11.6638038, headerLabel: `Tola/${currencyCode}` },
                    ];

                const activeUnitConfig = availableUnits.find((u) => u.id === tableUnit) || availableUnits[0];

                return (
                  <>
                    <div className="grid grid-cols-4 gap-1 sm:gap-2">
                      {availableUnits.map((u) => {
                        const isActive = activeUnitConfig.id === u.id;
                        return (
                          <button
                            key={u.id}
                            onClick={() => setTableUnit(u.id)}
                            className={`py-1.5 sm:py-2.5 px-0.5 sm:px-3 text-center text-[10px] xs:text-[11px] sm:text-sm font-bold uppercase tracking-wider transition-all cursor-pointer rounded-xs border select-none ${
                              isActive
                                ? "bg-[#765b00] border-[#765b00] text-white shadow-xs dark:bg-amber-500 dark:border-amber-400 dark:text-zinc-950 font-black"
                                : "bg-slate-800 border-slate-700 text-white hover:bg-slate-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-750 font-semibold"
                            }`}
                          >
                            {u.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Styled Table Matching Screenshot (100% Width on Mobile, Zero Horizontal Scroll, Website Charcoal/Gold Header) */}
                    <div className="rounded-lg border border-slate-200/90 dark:border-zinc-800 overflow-hidden w-full">
                      <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                          <tr className="bg-slate-900 dark:bg-zinc-800 text-white font-bold border-b-2 border-amber-500">
                            {/* Flag / Category Column */}
                            <th className="w-[30%] py-2 sm:py-2.5 px-1.5 sm:px-3 text-left font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">
                              <span className="inline-flex items-center gap-1.5">
                                <CountryFlag code={code} className="w-5 h-3.5 rounded-2xs inline-block shadow-2xs" />
                                <span className="hidden xs:inline text-[11px] sm:text-xs font-bold">Category</span>
                              </span>
                            </th>
                            {/* Dynamic Unit Header */}
                            <th className="w-[24%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">
                              {activeUnitConfig.headerLabel}
                            </th>
                            <th className="w-[15%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">High</th>
                            <th className="w-[15%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">Low</th>
                            <th className="w-[16%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-extrabold text-white tracking-tight text-[11px] xs:text-xs sm:text-sm">Change</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-200/80 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                          {(() => {
                            const mult = activeUnitConfig.mult;
                            const unitLabel = activeUnitConfig.id;

                            const firstItemLabel = unitLabel === "GRAM" 
                              ? "1 GRAM GOLD 24K" 
                              : `${unitLabel} GOLD 24K`;

                            const baseItems = code === "BD" ? [
                              { label: "22K Gold (২২ ক্যারেট স্বর্ণের দাম - হলমার্ক)", rateKey: "22k" as const },
                              { label: "21K Gold (২১ ক্যারেট ক্যাডমিয়াম সোনা)", rateKey: "21k" as const },
                              { label: "18K Gold (১৮ ক্যারেট সোনা)", rateKey: "18k" as const },
                              { label: "Traditional (সনাতন পদ্ধতির সোনা)", rateKey: "14k" as const },
                              { label: "14K Gold (১৪ ক্যারেট সোনা)", rateKey: "10k" as const },
                              { label: "Silver (রূপার বর্তমান দর)", rateKey: "silver" as const },
                            ] : [
                              { label: firstItemLabel, rateKey: "24k" as const },
                              { label: `${unitLabel} 22K`, rateKey: "22k" as const },
                              { label: `${unitLabel} 21K`, rateKey: "21k" as const },
                              { label: `${unitLabel} 18K`, rateKey: "18k" as const },
                              { label: `${unitLabel} 14K`, rateKey: "14k" as const },
                              { label: `${unitLabel} 10K`, rateKey: "10k" as const },
                              { label: `${unitLabel} 6K`, rateKey: "6k" as const },
                            ];

                            return baseItems.map((item, idx) => {
                              const basePerGram = item.rateKey === "silver" 
                                ? activeRates.silver 
                                : activeRates[item.rateKey as keyof typeof activeRates] as number;
                              const price = basePerGram * mult;
                              const changeFactor = (pctNum / 100) * (activeRates.isUp ? 1 : -1);
                              const change = price * changeFactor;
                              const high = price + Math.abs(change);
                              const low = price - Math.abs(change);
                              const dec = code === "BD" ? 0 : 2;

                              return (
                                <tr 
                                  key={idx}
                                  className="hover:bg-slate-50/90 dark:hover:bg-zinc-800/50 transition-colors"
                                >
                                  {/* Purity Name */}
                                  <td className="w-[30%] py-2 sm:py-2.5 px-1.5 sm:px-3 font-sans font-bold text-slate-900 dark:text-zinc-100 text-[11px] xs:text-xs sm:text-sm uppercase tracking-tight truncate leading-tight">
                                    {item.label}
                                  </td>
                                  {/* Main Price */}
                                  <td className="w-[24%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-bold text-slate-950 dark:text-white font-sans text-xs xs:text-[13px] sm:text-base tracking-tight tabular-nums whitespace-nowrap">
                                    {formatVal(price, dec)}
                                  </td>
                                  {/* High */}
                                  <td className="w-[15%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-sans font-normal text-slate-600 dark:text-zinc-300 text-[10px] xs:text-[11.5px] sm:text-sm tracking-tight tabular-nums whitespace-nowrap">
                                    {formatVal(high, dec)}
                                  </td>
                                  {/* Low */}
                                  <td className="w-[15%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-sans font-normal text-slate-600 dark:text-zinc-300 text-[10px] xs:text-[11.5px] sm:text-sm tracking-tight tabular-nums whitespace-nowrap">
                                    {formatVal(low, dec)}
                                  </td>
                                  {/* Change */}
                                  <td className={`w-[16%] py-2 sm:py-2.5 px-0.5 sm:px-2 text-right font-sans font-semibold text-[10px] xs:text-[11.5px] sm:text-sm tracking-tight tabular-nums whitespace-nowrap ${
                                    change >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                                  }`}>
                                    {change >= 0 ? `+${formatVal(change, dec)}` : `-${formatVal(Math.abs(change), dec)}`}
                                  </td>
                                </tr>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>

                    {/* Local Gold Measurement Conversion Guide (BD & IN SEO Safeguards) */}
                    {code === "BD" && (
                      <div className="p-2 sm:p-2.5 rounded-lg bg-amber-500/5 dark:bg-amber-400/5 border border-amber-500/20 text-[11px] sm:text-xs text-slate-700 dark:text-zinc-300 flex items-center justify-between flex-wrap gap-1.5">
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          🇧🇩 বাজুস স্বর্ণ পরিমাপের হিসাব:
                        </span>
                        <span>১ ভরি (তোলা) = ১৬ আনা = ৯৬ রতি = ১১.৬৬৪ গ্রাম</span>
                        <span>১ আনা = ৬ রতি = ০.৭২৯ গ্রাম</span>
                        <span className="text-slate-500 dark:text-zinc-400">(স্বর্ণের দাম ভরি ও গ্রাম প্রতি সঠিক বাজুস হিসাব)</span>
                      </div>
                    )}
                    {code === "IN" && (
                      <div className="p-2 sm:p-2.5 rounded-lg bg-amber-500/5 dark:bg-amber-400/5 border border-amber-500/20 text-[11px] sm:text-xs text-slate-700 dark:text-zinc-300 flex items-center justify-between flex-wrap gap-1.5">
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          🇮🇳 Indian Gold Measurement Guide:
                        </span>
                        <span>1 Tola = 11.6638 Grams</span>
                        <span>1 Sovereign (Pavan) = 8 Grams</span>
                        <span>10 Grams = 0.857 Tola</span>
                        <span>BIS 916 = 22K (91.6% Pure)</span>
                      </div>
                    )}
                  </>
                );
              })()}

            </div>

            {/* Box 1.2: Country Gold Price Highlights with 4-line display and Read More (India, UAE, Bangladesh, USA & Global) */}
            {/* INDIA HIGHLIGHTS */}
            {code === "IN" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3.5 sm:p-5 shadow-xs space-y-3">
                <div className="pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Today India Gold Price Highlights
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
                      Gold rate in India today, {indiaDateFormatted}, has {activeRates.isUp ? "increased" : "declined"} moderately. The 24K gold price is {displayPrice(spotGoldOunce, 2)} per ounce, {activeRates.isUp ? "up" : "down"} by {displayPrice(spotGoldOunceChange, 2)} or {pctNum.toFixed(2)}% from yesterday’s rate of {displayPrice(yesterdayOunceRate, 2)}.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      For buyers checking the 1 gm gold price, 24K gold is currently {displayPrice(activeRates["24k"], 2)} per gram. The gold price today 22K stands at {displayPrice(activeRates["22k"], 2)} per gram, while 21K gold is {displayPrice(activeRates["21k"], 2)} and 18K gold is {displayPrice(activeRates["18k"], 2)} per gram.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      These prices are updated and gives a quick reference for aaj ka gold ka bhav, sone ka bhav, 24ct gold price today in India. The buyers can also calculate the price for 5 gram gold or 1kg gold with the latest per gram rate.
                    </p>
                    <p>
                      Actual jewellery prices may vary due to making charges, dealer margins, and applicable GST on gold. Gold prices can also change during the day based on global market trends, currency movements, and local demand. Check this page regularly for the latest gold rate in India.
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
            )}

            {/* UAE & DUBAI HIGHLIGHTS (With All 16 UAE Keywords Naturally Embedded) */}
            {code === "AE" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3.5 sm:p-5 shadow-xs space-y-3">
                <div className="pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Today UAE &amp; Dubai Gold Price Highlights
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
                      Celebrated around the globe as the prestigious <strong className="font-semibold text-slate-800 dark:text-zinc-200">dubai city of gold</strong>, the Emirates offers guaranteed hallmark purity and duty-free bullion pricing. The <strong className="font-semibold text-slate-800 dark:text-zinc-200">today gold rate in uae</strong> stands at {displayPrice(activeRates["24k"], 2)} per gram for 24 Karat, with the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in dubai</strong> trading at {displayPrice(spotTola24k, 2)} per tola and {displayPrice(spotGoldOunce, 2)} per ounce. If you are tracking the <strong className="font-semibold text-slate-800 dark:text-zinc-200">dubai gold rate today</strong>, market indices have {activeRates.isUp ? "strengthened" : "softened"} by {pctNum.toFixed(2)}% in sync with international precious metals movements.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      For jewelry shoppers looking for bridal wear and classic ornaments, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in dubai today 22 carat</strong> is {displayPrice(activeRates["22k"], 2)} per gram. At this benchmark, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">today 22k gold rate in uae</strong> (widely checked as the <strong className="font-semibold text-slate-800 dark:text-zinc-200">uae gold rate today 22k</strong> and <strong className="font-semibold text-slate-800 dark:text-zinc-200">dubai gold rate 22 carat</strong>) presents significant savings over other world centers. All daily spot rates align with the official Dubai Gold &amp; Jewellery Group morning bulletin as well as the trusted <strong className="font-semibold text-slate-800 dark:text-zinc-200">khaleej times gold rate</strong>, providing complete price transparency across Deira Gold Souk, Meena Bazaar, and premier retail malls.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      Shoppers comparing leading retail jewelers can easily benchmark quotes against the <strong className="font-semibold text-slate-800 dark:text-zinc-200">malabar gold rate</strong>, Joyalukkas, and Kalyan Jewellers outlets across the country. In neighboring emirates, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in sharjah today</strong> and Abu Dhabi trades at the identical unified UAE benchmark. Furthermore, non-resident tourists and expatriates frequently compare these rates with the <strong className="font-semibold text-slate-800 dark:text-zinc-200">today gold rate in kerala</strong> to maximize value when traveling.
                    </p>
                    <p>
                      Whether you are checking the latest <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in dubai</strong>, evaluating bullion investment opportunities via the official <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in uae</strong>, or checking live updates on the <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate dubai</strong> and <strong className="font-semibold text-slate-800 dark:text-zinc-200">today gold rate in dubai</strong>, this portal provides continuous, verified figures for your convenience.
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
            )}

            {/* BANGLADESH HIGHLIGHTS (With All 4 BD Keywords Naturally Embedded) */}
            {code === "BD" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3.5 sm:p-5 shadow-xs space-y-3">
                <div className="pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Today Bangladesh Gold Price Highlights (আজকের সোনার দাম)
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
                      The authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in bangladesh today</strong> is regulated by the official circular issued by the Bangladesh Jeweller’s Association (BAJUS). Under the official BAJUS gold pricing framework, 22 Karat hallmark gold serves as the primary retail and investment benchmark across Bangladesh, responding dynamically to global bullion movements and USD to BDT exchange trends.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      For wedding jewelry and classic gold ornaments, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">22 carat gold price in bangladesh</strong> is {displayPrice(activeRates["22k"], 0)} per gram. At this per-gram rate, the widely popular <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k gold price in bangladesh</strong> for 1 vori (11.664 grams) is approximately {displayPrice(spotVori22k, 0)}. Furthermore, 21 Karat hallmark gold is priced at {displayPrice(activeRates["21k"], 0)} per gram ({displayPrice(spotVori21k, 0)} per vori), and traditional 18 Karat gold stands at {displayPrice(activeRates["18k"], 0)} per gram ({displayPrice(spotVori18k, 0)} per vori).
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      Jewelry shoppers across Dhaka (Baitul Mukarram, New Market, Bashundhara City), Chittagong, Sylhet, and regional districts rely on the authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">bajus gold price</strong> standards. When purchasing hallmarked ornaments from registered jewelers, consumers should also factor in the government-mandated 5% VAT and artisan making charges (মজুরি) per gram.
                    </p>
                    <p>
                      Check this page regularly for authentic, updated rates on 22 carat, 21 carat, and 18 carat gold in Bangladesh. Whether buying 1 ana, 1 vori, or sovereign gold coins, our live calculations ensure transparent pricing and dependable reference.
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
            )}

            {/* USA HIGHLIGHTS FOR COUNTRY PAGE (With All 6 USA Keywords Naturally Embedded) */}
            {code === "US" && (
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
                      The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price per gram</strong> in the United States today stands at {displayPrice(activeRates["24k"], 2)} for pure 24K bullion, with the spot gold ounce trading at {displayPrice(spotGoldOunce, 2)}, {activeRates.isUp ? "up" : "down"} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) from yesterday’s close. Investors tracking <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> will notice dynamic movement across COMEX futures and spot bullion desks amidst ongoing US dollar index shifts.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      For fine jewelry enthusiasts and retail buyers, the popular <strong className="font-semibold text-slate-800 dark:text-zinc-200">18k gold price per gram</strong> is currently {displayPrice(activeRates["18k"], 2)}, while the widely favored <strong className="font-semibold text-slate-800 dark:text-zinc-200">14k gold price per gram</strong> stands at {displayPrice(activeRates["14k"], 2)}. Budget-conscious and durable jewelry shoppers monitoring the <strong className="font-semibold text-slate-800 dark:text-zinc-200">10k gold price per gram</strong> will find it trading at {displayPrice(activeRates["10k"], 2)}, alongside 22K luxury jewelry at {displayPrice(activeRates["22k"], 2)} per gram.
                    </p>
                    <p className={!isHighlightsExpanded ? "mb-1.5" : ""}>
                      Physical white metal trading has also maintained strong momentum. Evaluating the <strong className="font-semibold text-slate-800 dark:text-zinc-200">silver gold silver price</strong> ratio provides essential guidance for precious metal portfolios, with 1 ounce of spot silver priced at {displayPrice(spotSilverOunce, 2)} ({displayPrice(activeRates.silver, 2)} per gram). Bullion investors trading American Gold Eagles, Canadian Maple Leafs, and fine silver rounds can rely on these live benchmarks for accurate market valuation.
                    </p>
                    <p>
                      Actual retail quotes may vary based on mint premiums, dealer buy-back spreads, state sales tax exemptions, and payment terms. Bookmark this page for continuous, real-time precious metals coverage in the United States.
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
            )}

            {/* GLOBAL / OTHER COUNTRIES HIGHLIGHTS */}
            {code !== "IN" && code !== "AE" && code !== "BD" && code !== "US" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3.5 sm:p-5 shadow-xs space-y-3">
                <div className="pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Today {countryName} Gold Price Highlights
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
                    <CountryHighlightsContent
                      code={code}
                      countryName={countryName}
                      currencyCode={currencyCode}
                      currencySymbol={currencySymbol}
                      localDateFormatted={localDateFormatted}
                      activeRates={activeRates}
                      spotGoldOunce={spotGoldOunce}
                      spotGoldOunceChange={spotGoldOunceChange}
                      yesterdayOunceRate={yesterdayOunceRate}
                      pctNum={pctNum}
                      displayPrice={displayPrice}
                      marketInfo={config.marketInfo}
                      isExpanded={isHighlightsExpanded}
                    />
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
            )}

            {/* Box 1.5: INDIA ONLY - Popular Weights Table & GST on Gold Breakdown */}
            {code === "IN" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3 sm:p-5 shadow-xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Scale className="w-4 h-4 text-amber-500" />
                      <span>Live Gold Rates by Weight in India (1 gm, 5g, 10g, 1kg Gold Price)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                      Compare 24ct gold price today, gold price today 22k (916 hallmark), 20 carat gold rate and 18K with 3% gst on gold across standard Indian denominations.
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full self-start sm:self-auto border border-amber-500/20">
                    Aaj Ka Sone Ka Bhav
                  </span>
                </div>

                {/* Denominations Table (Mobile-friendly, no overflow) */}
                <div className="rounded-lg border border-slate-200/90 dark:border-zinc-800 overflow-hidden w-full">
                  <table className="w-full text-left border-collapse table-fixed">
                    <thead>
                      <tr className="bg-slate-900 dark:bg-zinc-800 text-white font-bold text-[10px] xs:text-[11px] sm:text-xs">
                        <th className="w-[30%] py-2 px-1.5 sm:px-2.5">Weight / Unit</th>
                        <th className="w-[23%] py-2 px-1 sm:px-2 text-right">24ct Gold</th>
                        <th className="w-[23%] py-2 px-1 sm:px-2 text-right">22K (916)</th>
                        <th className="w-[24%] py-2 px-1 sm:px-2 text-right">With 3% GST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px] xs:text-xs font-mono">
                      {[
                        { label: "1 gm gold price", weight: 1, tag: "1 Gram" },
                        { label: "5 gram gold price", weight: 5, tag: "5 Grams" },
                        { label: "8 Grams (1 Sovereign)", weight: 8, tag: "1 Sovereign" },
                        { label: "10 Grams (Standard Benchmark)", weight: 10, tag: "10 Grams" },
                        { label: "20 carat gold rate (10g)", weight: 10, is20k: true, tag: "20K (10g)" },
                        { label: "100 Grams (Bullion Bar)", weight: 100, tag: "100 Grams" },
                        { label: "1kg gold price", weight: 1000, tag: "1 Kilogram" },
                      ].map((row, rIdx) => {
                        const p24 = activeRates["24k"] * row.weight;
                        const p22 = activeRates["22k"] * row.weight;
                        const p20 = (activeRates["24k"] * (20 / 24)) * row.weight;
                        const p22Gst = p22 * 1.03;

                        return (
                          <tr key={rIdx} className="hover:bg-amber-500/5 transition-colors">
                            <td className="py-2 px-1.5 sm:px-2.5 font-sans font-semibold text-slate-800 dark:text-zinc-200">
                              <span className="block font-bold text-slate-900 dark:text-white capitalize text-[11px] xs:text-xs">
                                {row.label}
                              </span>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {row.tag}
                              </span>
                            </td>
                            <td className="py-2 px-1 sm:px-2 text-right font-bold text-slate-900 dark:text-white">
                              {row.is20k ? displayPrice(p20, 0) : displayPrice(p24, 0)}
                            </td>
                            <td className="py-2 px-1 sm:px-2 text-right font-bold text-amber-700 dark:text-amber-400">
                              {row.is20k ? "—" : displayPrice(p22, 0)}
                            </td>
                            <td className="py-2 px-1 sm:px-2 text-right font-medium text-emerald-600 dark:text-emerald-400">
                              {row.is20k ? displayPrice(p20 * 1.03, 0) : displayPrice(p22Gst, 0)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* GST on Gold & Tax Calculation Guide Block */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/80 dark:border-zinc-700/60 space-y-1.5 text-xs">
                  <div className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-amber-500" />
                    <span>GST on Gold in India (Gold GST Rate Breakdown &amp; Calculation)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Ever asked <strong>sona kya rate hai</strong> after taxes? In India, gold jewelry purchases attract a statutory <strong>gold gst rate of 3%</strong> on pure gold value plus <strong>5% GST on making charges</strong>. For instance, today's 22K rate is ₹{displayPrice(activeRates["22k"] * 10, 0)} per 10g; adding typical 8-12% making charges and 3% GST on gold provides the authentic showroom billing price.
                  </p>
                </div>
              </div>
            )}

            {/* Box 2: Live Gold & Silver Price Chart Card */}
            <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1.5 sm:gap-2.5 mb-2 sm:mb-3">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <h2 className="font-display font-bold text-sm sm:text-base md:text-lg text-[#0b1c30] dark:text-white leading-snug">
                    Live Gold &amp; Silver Price Chart in {countryName} ({currencyCode})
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
                        {code === "BD" && <option value="Vori">Per Vori</option>}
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
                        {code !== "BD" && <option value="24k">24K Gold</option>}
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

                {/* Interactive Main SVG Area - Smooth US-Style Spline Chart */}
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
                      <linearGradient id={`countryGreenGrad-${code}`} x1="0%" x2="0%" y1="0%" y2="100%">
                        <stop offset="0%" stopColor="#c5e6c0" stopOpacity="0.80" />
                        <stop offset="100%" stopColor="#eaf5e8" stopOpacity="0.30" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid Lines & Highly Legible Y-Axis Price Ticks */}
                    {yAxisTicks.map((tickVal, idx) => {
                      const tickY = paddingTop + chartHeight * (1 - (tickVal - minYIndex) / (maxYIndex - minYIndex));

                      return (
                        <g key={idx}>
                          <line 
                            x1={paddingLeft} 
                            y1={tickY} 
                            x2={svgWidth - paddingRight} 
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
                            {formatVal(tickVal, tickVal >= 1000 ? 0 : 2)}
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
                    <path d={areaPathD} fill={`url(#countryGreenGrad-${code})`} />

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
            </div>

            {/* Box 3: Gold Price History in [Country Name] (30 Days) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-3 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h2 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                  Gold Price History in {countryName} (30 Days)
                </h2>
                <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                  Daily Closing Rates ({currencyCode})
                </span>
              </div>

              {/* History Table */}
              <div className="rounded-lg border border-slate-200/90 dark:border-zinc-800 overflow-hidden w-full">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-slate-900 dark:bg-zinc-800 text-white font-bold border-b-2 border-amber-500">
                      <th className="w-[30%] py-2 sm:py-2.5 px-2 sm:px-3 text-left font-bold text-white text-[11px] xs:text-xs sm:text-sm">Date</th>
                      <th className="w-[25%] py-2 sm:py-2.5 px-1 sm:px-2 text-right font-bold text-white text-[11px] xs:text-xs sm:text-sm">
                        {code === "BD" ? "22K (Vori)" : "24K (Gram)"}
                      </th>
                      <th className="w-[25%] py-2 sm:py-2.5 px-1 sm:px-2 text-right font-bold text-white text-[11px] xs:text-xs sm:text-sm">
                        {code === "BD" ? "21K (Vori)" : "22K (Gram)"}
                      </th>
                      <th className="w-[20%] py-2 sm:py-2.5 px-1 sm:px-2 text-right font-bold text-white text-[11px] xs:text-xs sm:text-sm">Change</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                    {displayedHistoryRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/90 dark:hover:bg-zinc-800/50 transition-colors">
                        <td className="w-[30%] py-2 sm:py-2.5 px-2 sm:px-3 font-sans font-medium text-slate-800 dark:text-zinc-200 text-[11px] xs:text-xs sm:text-sm">
                          {row.date}
                        </td>
                        <td className="w-[25%] py-2 sm:py-2.5 px-1 sm:px-2 text-right font-bold text-slate-950 dark:text-white font-mono text-xs xs:text-[13px] sm:text-sm">
                          {code === "BD" ? displayPrice(row.price22k * 11.6638038, 0) : displayPrice(row.price24k)}
                        </td>
                        <td className="w-[25%] py-2 sm:py-2.5 px-1 sm:px-2 text-right font-medium text-slate-700 dark:text-zinc-300 font-mono text-xs xs:text-[13px] sm:text-sm">
                          {code === "BD" ? displayPrice(row.price21k * 11.6638038, 0) : displayPrice(row.price22k)}
                        </td>
                        <td className={`w-[20%] py-2 sm:py-2.5 px-1 sm:px-2 text-right font-mono font-bold text-[11px] xs:text-xs sm:text-sm ${
                          row.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                        }`}>
                          {row.changePct}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => setShowAllHistory(!showAllHistory)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
                >
                  <span>{showAllHistory ? "Show Less (5 Days)" : "View Complete 30-Day Historical Trend"}</span>
                  {showAllHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

            </div>

          </div>

          {/* RIGHT COLUMN: Sidebar Widgets (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Widget 0: Gold Rate Performance Table (22K Vori for BD, Ounce 24K for other countries) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="pb-2.5 border-b border-slate-200/80 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="text-base sm:text-[17px] font-bold text-slate-800 dark:text-zinc-100 tracking-tight">
                  {code === "BD"
                    ? `Gold Rate in ${countryName} / 22K Vori`
                    : `Gold Rate in ${countryName} / Ounce 24K`}
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table 
                  className="w-full text-left border-collapse"
                  aria-label={
                    code === "BD"
                      ? `Gold Rate in ${countryName} / 22K Vori Historical Performance Table`
                      : `Gold Rate in ${countryName} / Ounce 24K Historical Performance Table`
                  }
                >
                  <caption className="sr-only">
                    {code === "BD"
                      ? `Historical returns and rate changes for 22K gold per vori in ${countryName} (${currencyCode})`
                      : `Historical returns and rate changes for 24K gold per ounce in ${countryName} (${currencyCode})`}
                  </caption>
                  <thead>
                    <tr className="text-xs sm:text-sm text-slate-900 dark:text-white font-bold">
                      <th className="py-2 px-3 font-bold text-left">Period</th>
                      <th className="py-2 px-3 font-bold text-center">Change</th>
                      <th className="py-2 px-3 font-bold text-right">Change %</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs sm:text-sm">
                    {countryGoldPerformance.map((row, idx) => {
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
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-500" />
                  <span>Market Summary ({currencyCode})</span>
                </h3>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  LIVE
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
                {/* Spot Gold */}
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">
                    {code === "BD" ? "22K Gold (1 Vori)" : "Spot Gold (1 oz)"}
                  </span>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {displayPrice(code === "BD" ? spotVori22k : spotGoldOunce)}
                    </div>
                    <div className={`text-[11px] font-bold ${activeRates.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {activeRates.changePct}
                    </div>
                  </div>
                </div>

                {/* Gold Futures */}
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">Gold Futures (1 oz)</span>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {displayPrice(goldFuturesOunce)}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-bold">+0.38%</div>
                  </div>
                </div>

                {/* Silver */}
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">Silver Spot (1 oz)</span>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {displayPrice(spotSilverOunce)}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-bold">+0.35%</div>
                  </div>
                </div>

                {/* Platinum */}
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">Platinum (1 oz)</span>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {displayPrice(spotGoldOunce * 0.38)}
                    </div>
                    <div className="text-[11px] text-slate-500">-0.12%</div>
                  </div>
                </div>

                {/* Palladium */}
                <div className="py-2 flex items-center justify-between">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">Palladium (1 oz)</span>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {displayPrice(spotGoldOunce * 0.36)}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-bold">+0.65%</div>
                  </div>
                </div>

                {/* Trading Range Progress Bar */}
                <div className="pt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                    <span>Day Low: {displayPrice((code === "BD" ? activeRates["22k"] : activeRates["24k"]) * 0.995)}</span>
                    <span>Day High: {displayPrice((code === "BD" ? activeRates["22k"] : activeRates["24k"]) * 1.005)}</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden relative">
                    <div 
                      className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, Math.max(15, (pctNum * 80) + 40))}%` }} 
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowMarketModal(true)}
                className="w-full mt-2 py-2 text-center text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-100 dark:bg-zinc-800/80 hover:bg-slate-200/80 rounded-lg transition-colors cursor-pointer"
              >
                View Detailed Market Indicators
              </button>
            </div>

            {/* Widget 2: Gold Calculator (Sidebar Compact Widget) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-amber-500" />
                  <span>Gold Calculator ({countryName})</span>
                </h3>
              </div>

              {/* By Weight / By Price Tabs */}
              <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-zinc-800 p-1 rounded-lg text-xs font-bold">
                <button
                  onClick={() => setCalcTab("weight")}
                  className={`py-1.5 rounded-md transition-all cursor-pointer ${
                    calcTab === "weight"
                      ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-2xs font-extrabold"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-900"
                  }`}
                >
                  By Weight
                </button>
                <button
                  onClick={() => setCalcTab("price")}
                  className={`py-1.5 rounded-md transition-all cursor-pointer ${
                    calcTab === "price"
                      ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-2xs font-extrabold"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-900"
                  }`}
                >
                  By Budget
                </button>
              </div>

              {/* Inputs */}
              <div className="space-y-2.5 text-xs">
                {calcTab === "weight" ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          Weight:
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={calcWeight}
                          onChange={(e) => setCalcWeight(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          Unit:
                        </label>
                        <select
                          value={calcUnit}
                          onChange={(e) => setCalcUnit(e.target.value as WeightUnitType)}
                          className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="Gram">Gram</option>
                          <option value="Ounce">Troy Oz</option>
                          <option value="Tola">Tola</option>
                          <option value="Vori">Vori</option>
                          <option value="Kilogram">Kilogram</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                        Purity:
                      </label>
                      <select
                        value={calcPurity}
                        onChange={(e) => setCalcPurity(e.target.value as PurityType)}
                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      >
                        {code !== "BD" && <option value="24K">24K (99.9% Pure Gold)</option>}
                        <option value="22K">22K (91.6% Gold)</option>
                        <option value="21K">21K (87.5% Gold)</option>
                        <option value="18K">18K (75.0% Gold)</option>
                        <option value="14K">14K (58.3% Gold)</option>
                        <option value="Silver">Silver (99.9%)</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                        Budget ({currencyCode}):
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={calcPriceAmount}
                        onChange={(e) => setCalcPriceAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          Purity:
                        </label>
                        <select
                          value={calcPurity}
                          onChange={(e) => setCalcPurity(e.target.value as PurityType)}
                          className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          {code !== "BD" && <option value="24K">24K Gold</option>}
                          <option value="22K">22K Gold</option>
                          <option value="21K">21K Gold</option>
                          <option value="18K">18K Gold</option>
                          <option value="14K">14K Gold</option>
                          <option value="Silver">Silver</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          Calculate In:
                        </label>
                        <select
                          value={calcTargetUnit}
                          onChange={(e) => setCalcTargetUnit(e.target.value as WeightUnitType)}
                          className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="Gram">Grams</option>
                          <option value="Ounce">Troy Oz</option>
                          <option value="Tola">Tola</option>
                          <option value="Vori">Vori</option>
                          <option value="Kilogram">Kilogram</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Calculator Result Box */}
              <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3 text-center space-y-1">
                {calcTab === "weight" ? (
                  <>
                    <div className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      Estimated Total Price:
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-400 font-mono">
                      {displayPrice(calcWeightResult.totalAmount)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                      Rate: {displayPrice(calcWeightResult.gramRate)}/g ({calcPurity})
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      You Can Purchase:
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-400 font-mono">
                      {calcPriceResult.targetQuantity.toFixed(3)} {calcPriceResult.targetUnit}s
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                      Total: {calcPriceResult.totalGrams.toFixed(2)} grams of {calcPurity}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Widget 3: Popular Countries */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-500" />
                  <span>Popular Countries</span>
                </h3>
              </div>

              <div className="space-y-2">
                {popularCountries.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => onNavigateToScreen(c.screenId, c.path)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-semibold transition-all border text-left cursor-pointer ${
                      c.code === code
                        ? "bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300"
                        : "bg-slate-50 dark:bg-zinc-800/60 border-slate-200/70 dark:border-zinc-800 hover:border-amber-400 hover:bg-amber-500/5 text-slate-700 dark:text-zinc-300"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <CountryFlag code={c.code} className="w-5 h-3.5 rounded-2xs shadow-2xs shrink-0" />
                      <span className="font-bold truncate">{c.name}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold">{c.currentPrice}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </div>

        </div>


        {/* Bottom 3-Card Row: About Data Source, Latest News, FAQ */}
        <section aria-label="Country Information and Resources" className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start pt-2">
          
          {/* Card 1: Gold Price Data Source & Bullion Profile / Market Authority */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3.5 h-full flex flex-col justify-between">
            {code === "AE" ? (
              <div>
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                  <Landmark className="w-4 h-4" />
                  <span>Market Authority</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                  Understanding Gold Rates in Dubai and the UAE
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                    <h4 className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5 text-xs sm:text-[13px]">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>How Gold Prices Are Updated in Dubai</span>
                    </h4>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      UAE gold prices are usually quoted in UAE dirhams and are in line with the international gold market trends. Fluctuations in world prices, exchange rates and market demand can affect the local price.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                    <h4 className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5 text-xs sm:text-[13px]">
                      <Scale className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>22K Gold Rate in the UAE</span>
                    </h4>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      22K gold is commonly used in jewelry and its daily price is an important reference point for buyers. You can compare UAE gold rate today 22K with 24K and other purity levels to know the difference in gold content and price.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                    <h4 className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5 text-xs sm:text-[13px]">
                      <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Gold Prices Across the UAE</span>
                    </h4>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      Dubai is one of the best-known gold markets in the region, but buyers also look at prices in Sharjah and other emirates. Users can compare local market information by checking gold price in Sharjah today with that in Dubai.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                  <Landmark className="w-4 h-4" />
                  <span>Market Authority</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  {countryName} Bullion &amp; Exchange Profile
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-3">
                  {config.marketInfo.overviewText}
                </p>

                {/* Source Details & Status Metadata */}
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                      <span>Primary Benchmark Exchange</span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-zinc-400">
                      {config.marketInfo.exchange}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-amber-500" />
                      <span>Hallmark &amp; Quality Standard</span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-zinc-400">
                      {config.marketInfo.hallmark}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-amber-500" />
                      <span>Taxation &amp; Import Duties</span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-zinc-400">
                      {config.marketInfo.taxNotes}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 text-[11px] text-slate-400">
              Official Currency: <span className="font-bold text-slate-700 dark:text-zinc-300">{currencyCode} ({currencySymbol})</span> • Timezone: <span className="font-bold text-slate-700 dark:text-zinc-300">{config.timeZone}</span>
            </div>
          </div>

          {/* Card 2: Latest Gold News */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3.5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Latest {countryName} Gold News</span>
                </h3>
                <button
                  onClick={() => onNavigateToScreen("news", "/news")}
                  className="text-xs text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>

              {latestNews.length === 0 ? (
                <div className="py-8 text-center text-slate-400 dark:text-zinc-500 text-xs space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-zinc-300">
                    No gold news published yet for {countryName}
                  </p>
                  <p>
                    Articles published targeting {countryName} will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 divide-y divide-slate-100 dark:divide-zinc-800">
                  {latestNews.map((art, idx) => {
                    const articleImg = art.imageUrl || art.image;
                    const targetUrl = `/news/${art.slug || art.id}`;
                    return (
                      <a
                        key={art.id || idx}
                        href={targetUrl}
                        onClick={(e) => {
                          if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            onNavigateToScreen("news", targetUrl);
                          }
                        }}
                        className="pt-3 first:pt-0 group cursor-pointer block no-underline"
                      >
                        <div className="flex gap-2.5">
                          {articleImg && (
                            <img
                              src={articleImg}
                              alt={art.title}
                              className="w-16 h-12 rounded object-cover shrink-0 border border-slate-200 dark:border-zinc-700"
                            />
                          )}
                          <div className="space-y-1 min-w-0">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                              {art.title}
                            </h4>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400">
                              <span>{art.readTime || "2 min read"}</span>
                              <span>•</span>
                              <span>{art.date || "Today"}</span>
                            </div>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => onNavigateToScreen("news", "/news")}
                className="w-full py-2 text-center text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-amber-600 bg-slate-50 dark:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
              >
                Read Market Analyses &amp; Reports
              </button>
            </div>
          </div>

          {/* Card 3: Country-Specific SEO FAQ */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-xs space-y-3.5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-500" />
                  <span>{countryName} Gold FAQs</span>
                </h3>
                <span className="text-[10px] text-slate-400 font-mono">Expert Guide</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {dynamicFaqs.slice(0, 4).map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={idx} className="py-2.5 first:pt-0">
                      <button
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between text-left gap-2 group cursor-pointer"
                      >
                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {faq.question}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <p data-nosnippet className="mt-1.5 text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed font-sans">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 text-[11px] text-slate-400 text-center">
              Have more questions? Check our comprehensive gold trading guides.
            </div>
          </div>

        </section>

        {/* Footnote & Regulatory Bar */}
        <div className="bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-3 sm:p-4 text-[11px] text-slate-500 dark:text-zinc-400 space-y-1">
          <p className="font-semibold text-slate-700 dark:text-zinc-300">
            Official Compliance &amp; Market Disclosure ({countryName}):
          </p>
          <p className="leading-relaxed">
            All prices are provided for informational benchmarking purposes based on active spot bullion rates and local market estimates in {countryName}. Retail jewelry prices will include making charges, design fees, statutory VAT/GST, and jeweler markups. Verify rates with certified bullion dealers and hallmarked jewelers before executing transactions.
          </p>
        </div>

      </main>

      {/* Global Shared Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />

      {/* Market Indicators Modal */}
      {showMarketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-amber-500" />
                <span>Market Indicators &amp; Ratios ({countryName})</span>
              </h3>
              <button
                onClick={() => setShowMarketModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                <span className="font-semibold text-slate-700 dark:text-zinc-300">Gold/Silver Ratio</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {((code === "BD" ? activeRates["22k"] : activeRates["24k"]) / Math.max(0.01, activeRates.silver)).toFixed(1)}:1
                </span>
              </div>
              {code !== "BD" ? (
                <>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Local Currency Spot (10g 24K)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["24k"] * 10)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Local Currency Spot (10g 22K)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["22k"] * 10)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Standard 1kg Bar (24K Pure)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["24k"] * 1000)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Standard 1 Tola / Vori (24K)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["24k"] * 11.6638)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Local Currency Spot (10g 22K)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["22k"] * 10, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Local Currency Spot (10g 21K)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["21k"] * 10, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Standard 1kg Bar (22K Hallmark)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["22k"] * 1000, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Standard 1 Vori (22K BAJUS)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {displayPrice(activeRates["22k"] * 11.6638, 0)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setShowMarketModal(false)}
              className="w-full py-2.5 bg-slate-900 dark:bg-amber-500 text-white dark:text-zinc-950 font-bold rounded-xl text-xs hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close Indicator Window
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
