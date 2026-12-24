import React, { useState, useMemo, useEffect } from "react";
import { 
  TrendingUp, TrendingDown, Search, Globe, ChevronLeft, ChevronRight, 
  ChevronDown, ChevronUp, Calculator, Calendar, Clock, Shield, Zap, 
  ArrowRight, ArrowUp, ArrowDown, Filter,
  Wallet, BarChart3, Database, Coins, Share2, Rss,
  Award, Sparkles, ExternalLink, Layers, MapPin, CheckCircle2, HelpCircle,
  Newspaper, Check
} from "lucide-react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import CountryFlag from "./CountryFlag";
import { 
  getStoredBangladeshRates, 
  subscribeToGoldPriceUpdates, 
  BangladeshGoldSyncData,
  getStoredIndiaRates,
  subscribeToIndiaGoldPriceUpdates,
  IndiaGoldSyncData,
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
  buildSmoothSvgPath,
  buildSmoothAreaPath,
  CountryHistoryLogMap,
} from "../lib/usChartHistory";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { 
  fetchNewsArticlesFromApi, 
  getLocalNewsArticles, 
  subscribeNewsUpdates, 
  NewsArticleItem 
} from "../lib/newsStore";

interface GoldPricesPageProps {
  onNavigateToScreen: (screenId: string, specificPath?: string) => void;
}

export default function GoldPricesPage({ onNavigateToScreen }: GoldPricesPageProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Live News State
  const [globalNews, setGlobalNews] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());

  useEffect(() => {
    fetchNewsArticlesFromApi().then((data) => setGlobalNews(data));
    const unsub = subscribeNewsUpdates((updated) => setGlobalNews(updated));
    return unsub;
  }, []);
  const [currency, setCurrency] = useState("USD");
  const [searchQuery, setSearchQuery] = useState("");

  // Live Bangladesh sync rates
  const [bdSyncData, setBdSyncData] = useState<BangladeshGoldSyncData>(() => getStoredBangladeshRates());

  // Live India sync rates
  const [indiaSyncData, setIndiaSyncData] = useState<IndiaGoldSyncData>(() => getStoredIndiaRates());

  // Live Global country rates & per-country history log
  const [globalRatesMap, setGlobalRatesMap] = useState<GlobalCountryRatesMap>(() => getStoredGlobalCountryRates());
  const [countryHistoryLog, setCountryHistoryLog] = useState<CountryHistoryLogMap>(() => getStoredCountryHistoryLog());

  // Market status & countdown calculation (Bullion Market trading hours)
  const [marketCountdown, setMarketCountdown] = useState<string>("3d 19:01:23");
  const [isMarketOpen, setIsMarketOpen] = useState<boolean>(true);

  useEffect(() => {
    const updateMarketStatus = () => {
      const now = new Date();
      const utcDay = now.getUTCDay(); // 0 is Sunday, 5 is Friday, 6 is Saturday
      const utcHour = now.getUTCHours();
      const isWeekendClosed = (utcDay === 5 && utcHour >= 21) || utcDay === 6 || (utcDay === 0 && utcHour < 22);

      if (isWeekendClosed) {
        setIsMarketOpen(false);
        let daysUntilOpen = (7 - utcDay) % 7;
        if (utcDay === 5) daysUntilOpen = 2;
        if (utcDay === 6) daysUntilOpen = 1;
        const target = new Date(now);
        target.setUTCDate(now.getUTCDate() + daysUntilOpen);
        target.setUTCHours(22, 0, 0, 0);
        const diffMs = Math.max(0, target.getTime() - now.getTime());
        const d = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const h = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
        const m = Math.floor((diffMs / (1000 * 60)) % 60);
        const s = Math.floor((diffMs / 1000) % 60);
        setMarketCountdown(`${d > 0 ? `${d}d ` : ""}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
      } else {
        setIsMarketOpen(true);
        let daysUntilClose = (5 - utcDay + 7) % 7;
        const target = new Date(now);
        target.setUTCDate(now.getUTCDate() + daysUntilClose);
        target.setUTCHours(21, 0, 0, 0);
        const diffMs = Math.max(0, target.getTime() - now.getTime());
        const d = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const h = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
        const m = Math.floor((diffMs / (1000 * 60)) % 60);
        const s = Math.floor((diffMs / 1000) % 60);
        setMarketCountdown(`${d > 0 ? `${d}d ` : ""}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
      }
    };

    updateMarketStatus();
    const interval = setInterval(updateMarketStatus, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);

    const unsubscribeBd = subscribeToGoldPriceUpdates((updated) => {
      setBdSyncData(updated);
    });
    const unsubscribeIndia = subscribeToIndiaGoldPriceUpdates((updated) => {
      setIndiaSyncData(updated);
    });
    const unsubscribeGlobal = subscribeToGlobalCountryRates((updated) => {
      setGlobalRatesMap(updated);
    });
    const unsubscribeHistory = subscribeToCountryHistoryLog((logMap) => {
      setCountryHistoryLog(logMap);
    });

    // Initial sync
    const freshGlobal = fetchAndSyncGlobalCountryRates();
    setGlobalRatesMap(freshGlobal);
    fetchGlobalCountryRatesFromApi()
      .then((apiRates) => {
        setGlobalRatesMap(apiRates);
        setCountryHistoryLog(getStoredCountryHistoryLog());
      })
      .catch(() => {});

    // Auto update every 1 hour (3600000 ms)
    const hourlyInterval = setInterval(() => {
      fetchAndSyncGlobalCountryRates();
    }, 3600000);

    return () => {
      unsubscribeBd();
      unsubscribeIndia();
      unsubscribeGlobal();
      unsubscribeHistory();
      clearInterval(hourlyInterval);
    };
  }, []);
  
  // Dynamic states for interactive home page layout matching mockup
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>("US");
  const [selectedCurrency, setSelectedCurrency] = useState<string>("USD");
  const [activeUnitFilter, setActiveUnitFilter] = useState<"purity" | "weight" | "ounce" | "tola">("purity");
  const [chartRange, setChartRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");

  // Multi-country dynamic ticker table states matching user screenshot
  const [marketSearchQuery, setMarketSearchQuery] = useState<string>("");
  const [showAllMarketsList, setShowAllMarketsList] = useState<boolean>(false);

  // Dynamic helper to retrieve the live 24K base rate per gram for any country from admin/storage sync
  const getLiveCountryBaseRate = (
    code: string,
    countryId: string,
    globalRates: GlobalCountryRatesMap,
    bdSync: BangladeshGoldSyncData,
    indiaSync: IndiaGoldSyncData,
    fallbackBase: number
  ): number => {
    if (code === "BD") {
      if (globalRates?.["BD"]?.rates?.["24k"] && typeof globalRates["BD"].rates["24k"] === "number" && globalRates["BD"].rates["24k"] > 0) {
        return globalRates["BD"].rates["24k"];
      }
      return bdSync?.rates?.["24k"]?.pricePerGram || fallbackBase;
    }
    if (code === "IN") {
      if (globalRates?.["IN"]?.rates?.["24k"] && typeof globalRates["IN"].rates["24k"] === "number" && globalRates["IN"].rates["24k"] > 0) {
        return globalRates["IN"].rates["24k"];
      }
      return indiaSync?.rates?.["24k"]?.pricePerGram || fallbackBase;
    }
    const synced = globalRates?.[code];
    if (synced && synced.rates && typeof synced.rates["24k"] === "number" && synced.rates["24k"] > 0) {
      return synced.rates["24k"];
    }
    const cfg = COUNTRY_SEO_CONFIGS[code];
    if (cfg && cfg.rates && typeof cfg.rates["24k"] === "number" && cfg.rates["24k"] > 0) {
      return cfg.rates["24k"];
    }
    return fallbackBase;
  };

  const [liveCountryMarkets, setLiveCountryMarkets] = useState(() => {
    const rawList = [
      { id: "usa", country: "USA", code: "US", flag: "🇺🇸", currencyName: "US Dollar", currencyCode: "USD", fallbackBase: 119.64, decimals: 2 },
      { id: "dubai", country: "Dubai", code: "AE", flag: "🇦🇪", currencyName: "UAE Dirham", currencyCode: "AED", fallbackBase: 519.335, decimals: 3 },
      { id: "saudi", country: "Saudi Arabia", code: "SA", flag: "🇸🇦", currencyName: "Saudi Riyal", currencyCode: "SAR", fallbackBase: 531.19, decimals: 2 },
      { id: "singapore", country: "Singapore", code: "SG", flag: "🇸🇬", currencyName: "Singapore Dollar", currencyCode: "SGD", fallbackBase: 178.92, decimals: 2 },
      { id: "canada", country: "Canada", code: "CA", flag: "🇨🇦", currencyName: "Canadian Dollar", currencyCode: "CAD", fallbackBase: 194.825, decimals: 3 },
      { id: "australia", country: "Australia", code: "AU", flag: "🇦🇺", currencyName: "Australian Dollar", currencyCode: "AUD", fallbackBase: 195.885, decimals: 3 },
      { id: "qatar", country: "Qatar", code: "QA", flag: "🇶🇦", currencyName: "Qatari Riyal", currencyCode: "QAR", fallbackBase: 515.61, decimals: 2 },
      { id: "uk", country: "UK", code: "GB", flag: "🇬🇧", currencyName: "British Pound", currencyCode: "GBP", fallbackBase: 104.410, decimals: 3 },
      { id: "uae", country: "UAE", code: "AE", flag: "🇦🇪", currencyName: "UAE Dirham", currencyCode: "AED", fallbackBase: 519.335, decimals: 3 },
      { id: "kuwait", country: "Kuwait", code: "KW", flag: "🇰🇼", currencyName: "Kuwaiti Dinar", currencyCode: "KWD", fallbackBase: 43.70, decimals: 2 },
      { id: "euro", country: "Euro", code: "EU", flag: "🇪🇺", currencyName: "Euro", currencyCode: "EUR", fallbackBase: 121.597, decimals: 3 },
      { id: "pakistan", country: "Pakistan", code: "PK", flag: "🇵🇰", currencyName: "Pakistani Rupee", currencyCode: "PKR", fallbackBase: 39222.02, decimals: 2 },
      { id: "india", country: "India", code: "IN", flag: "🇮🇳", currencyName: "Indian Rupee", currencyCode: "INR", fallbackBase: 13413.27, decimals: 2 },
      { id: "malaysia", country: "Malaysia", code: "MY", flag: "🇲🇾", currencyName: "Malaysian Ringgit", currencyCode: "MYR", fallbackBase: 574.76, decimals: 2 },
      { id: "philippines", country: "Philippines", code: "PH", flag: "🇵🇭", currencyName: "Philippine Peso", currencyCode: "PHP", fallbackBase: 8828.35, decimals: 2 },
      { id: "bangladesh", country: "Bangladesh", code: "BD", flag: "🇧🇩", currencyName: "Bangladeshi Taka", currencyCode: "BDT", fallbackBase: 15685.00, decimals: 2 },
      { id: "bahrain", country: "Bahrain", code: "BH", flag: "🇧🇭", currencyName: "Bahraini Dinar", currencyCode: "BHD", fallbackBase: 53.48, decimals: 2 },
      { id: "oman", country: "Oman", code: "OM", flag: "🇴🇲", currencyName: "Omani Rial", currencyCode: "OMR", fallbackBase: 54.65, decimals: 2 },
      { id: "turkey", country: "Turkey", code: "TR", flag: "🇹🇷", currencyName: "Turkish Lira", currencyCode: "TRY", fallbackBase: 4785.20, decimals: 2 },
      { id: "japan", country: "Japan", code: "JP", flag: "🇯🇵", currencyName: "Japanese Yen", currencyCode: "JPY", fallbackBase: 22450.00, decimals: 0 },
      { id: "switzerland", country: "Switzerland", code: "CH", flag: "🇨🇭", currencyName: "Swiss Franc", currencyCode: "CHF", fallbackBase: 125.60, decimals: 2 },
    ];

    const storedGlobal = getStoredGlobalCountryRates();
    const storedBd = getStoredBangladeshRates();
    const storedIndia = getStoredIndiaRates();
    const now = Date.now();

    return rawList.map((item, index) => {
      const dynamicBase = getLiveCountryBaseRate(item.code, item.id, storedGlobal, storedBd, storedIndia, item.fallbackBase);
      // Stagger initial active vs hold states
      const isInitialActive = ["usa", "dubai", "canada", "australia", "uk", "uae", "euro"].includes(item.id);
      const isInitialDown = ["usa", "dubai", "canada", "australia", "uk", "uae", "euro"].includes(item.id);
      const initialHoldSec = 10 + ((index * 3) % 21); // staggered hold duration between 10s and 30s

      return {
        id: item.id,
        country: item.country,
        code: item.code,
        flag: item.flag,
        currencyName: item.currencyName,
        currencyCode: item.currencyCode,
        baseGram: dynamicBase,
        currentGram: dynamicBase,
        decimals: item.decimals,
        tickStatus: isInitialActive ? (isInitialDown ? ("down" as const) : ("up" as const)) : ("neutral" as const),
        lastTickTime: isInitialActive ? now : 0,
        nextEligibleTickTime: now + (initialHoldSec * 1000),
      };
    });
  });

  // Dynamic sync: whenever rates are updated in Admin Panel (or auto-synced across tabs/pages),
  // immediately update the country base price in this live home table as requested!
  useEffect(() => {
    setLiveCountryMarkets((prev) => {
      let hasChanges = false;
      const now = Date.now();
      const updated = prev.map((item) => {
        const dynamicBase = getLiveCountryBaseRate(
          item.code,
          item.id,
          globalRatesMap,
          bdSyncData,
          indiaSyncData,
          item.baseGram
        );

        if (Math.abs(dynamicBase - item.baseGram) > 0.0001) {
          hasChanges = true;
          const isHigher = dynamicBase > item.baseGram;
          return {
            ...item,
            baseGram: dynamicBase,
            currentGram: dynamicBase,
            tickStatus: isHigher ? ("up" as const) : ("down" as const),
            lastTickTime: now,
            nextEligibleTickTime: now + 15000, // hold stable for 15s after admin manual update
          };
        }
        return item;
      });
      return hasChanges ? updated : prev;
    });
  }, [globalRatesMap, bdSyncData, indiaSyncData]);

  // Automated live tick fluctuation simulation matching user specifications:
  // Updates randomly 3, 5, 7, or 10 countries per cycle, while others hold their price for 10-30 seconds
  useEffect(() => {
    const tickInterval = setInterval(() => {
      setLiveCountryMarkets((prev) => {
        const now = Date.now();

        // 1. Transition active green/red highlights back to clean neutral text after 5.5s
        const updatedList = prev.map((item) => {
          if (item.tickStatus !== "neutral" && now - item.lastTickTime >= 5500) {
            return {
              ...item,
              tickStatus: "neutral" as const,
            };
          }
          return item;
        });

        // 2. Identify all countries whose 10-30s hold period has elapsed
        const eligibleIndices: number[] = [];
        updatedList.forEach((item, idx) => {
          if (now >= item.nextEligibleTickTime) {
            eligibleIndices.push(idx);
          }
        });

        // If no countries are currently eligible (all holding), keep holding
        if (eligibleIndices.length === 0) {
          return updatedList;
        }

        // 3. User requested: "kokhono 5ta kokono 10ta kokono 3ta kokono 7ta amon random vabe hobe"
        const countChoices = [3, 5, 3, 7, 5, 10, 3, 7, 5];
        const desiredCount = countChoices[Math.floor(Math.random() * countChoices.length)];
        const countToPick = Math.min(desiredCount, eligibleIndices.length);

        // Shuffle eligible candidates to pick randomly
        const shuffled = [...eligibleIndices].sort(() => 0.5 - Math.random());
        const selectedIndices = new Set(shuffled.slice(0, countToPick));

        return updatedList.map((item, idx) => {
          if (selectedIndices.has(idx)) {
            // Mean-reverting direction around baseGram
            const deviation = (item.currentGram - item.baseGram) / item.baseGram;
            let direction: "up" | "down";
            if (deviation > 0.007) {
              direction = Math.random() < 0.72 ? "down" : "up";
            } else if (deviation < -0.007) {
              direction = Math.random() < 0.72 ? "up" : "down";
            } else {
              direction = Math.random() > 0.49 ? "up" : "down";
            }

            // Realistic fractional tick delta (0.012% to 0.035%)
            const pctDelta = (0.00012 + Math.random() * 0.00023) * (direction === "up" ? 1 : -1);
            let newGram = item.currentGram + item.baseGram * pctDelta;

            // Strict bounds within ±1.2% of baseGram
            if (newGram > item.baseGram * 1.012) newGram = item.baseGram * 1.011;
            if (newGram < item.baseGram * 0.988) newGram = item.baseGram * 0.989;

            const decimals = item.decimals;

            // User requested: "abar kisu country ar price update hold thakbe 10-20 ba 30 sec amon vabe"
            const holdSeconds = 10 + Math.floor(Math.random() * 21); // 10 to 30 seconds
            const nextEligible = now + holdSeconds * 1000;

            return {
              ...item,
              currentGram: newGram,
              decimals,
              tickStatus: direction,
              lastTickTime: now,
              nextEligibleTickTime: nextEligible,
            };
          }
          return item;
        });
      });
    }, 3000);

    return () => clearInterval(tickInterval);
  }, []);

  // Calculator state
  const [calcMode, setCalcMode] = useState<"weight" | "price">("weight");
  const [calcWeightVal, setCalcWeightVal] = useState<number>(1);
  const [calcUnitVal, setCalcUnitVal] = useState<string>("Gram");
  const [calcPurityVal, setCalcPurityVal] = useState<string>("24k");
  const [calcCountryCode, setCalcCountryCode] = useState<string>("US");

  // Trend Chart State (Matching Country Gold Price Page)
  const [trendCountryCode, setTrendCountryCode] = useState<string>("US");
  const [trendTimeframe, setTrendTimeframe] = useState<string>("30 DAYS");
  const [trendUnit, setTrendUnit] = useState<"Gram" | "Oz" | "Vori" | "Tola" | "KG">("Gram");
  const [trendKarat, setTrendKarat] = useState<"24k" | "22k" | "21k" | "18k" | "silver">("24k");
  const [trendHoverIndex, setTrendHoverIndex] = useState<number | null>(null);
  const trendTimeframes = ["7 DAYS", "30 DAYS", "6 MONTHS", "1 YEAR"];

  // Sidebar FAQ state
  const [sidebarFaqOpenIndex, setSidebarFaqOpenIndex] = useState<number | null>(null);

  // FAQ state for bottom section
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  // Available countries for dropdowns
  const supportedDropdownCountries = useMemo(() => [
    { code: "US", name: "United States", flag: "🇺🇸", currency: "USD", symbol: "$" },
    { code: "IN", name: "India", flag: "🇮🇳", currency: "INR", symbol: "₹" },
    { code: "BD", name: "Bangladesh", flag: "🇧🇩", currency: "BDT", symbol: "৳" },
    { code: "GB", name: "United Kingdom", flag: "🇬🇧", currency: "GBP", symbol: "£" },
    { code: "AE", name: "UAE (Dubai)", flag: "🇦🇪", currency: "AED", symbol: "AED " },
    { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", currency: "SAR", symbol: "SAR " },
    { code: "CA", name: "Canada", flag: "🇨🇦", currency: "CAD", symbol: "CAD $" },
    { code: "AU", name: "Australia", flag: "🇦🇺", currency: "AUD", symbol: "AUD $" },
    { code: "SG", name: "Singapore", flag: "🇸🇬", currency: "SGD", symbol: "SGD $" },
    { code: "MY", name: "Malaysia", flag: "🇲🇾", currency: "MYR", symbol: "RM " },
    { code: "PK", name: "Pakistan", flag: "🇵🇰", currency: "PKR", symbol: "Rs " },
    { code: "QA", name: "Qatar", flag: "🇶🇦", currency: "QAR", symbol: "QAR " },
    { code: "KW", name: "Kuwait", flag: "🇰🇼", currency: "KWD", symbol: "KWD " },
    { code: "OM", name: "Oman", flag: "🇴🇲", currency: "OMR", symbol: "OMR " },
    { code: "BH", name: "Bahrain", flag: "🇧🇭", currency: "BHD", symbol: "BHD " },
    { code: "JP", name: "Japan", flag: "🇯🇵", currency: "JPY", symbol: "¥" },
  ], []);

  // Real-time rates helper for any country
  const getCountryRateInfo = (code: string) => {
    const item = supportedDropdownCountries.find(c => c.code === code) || supportedDropdownCountries[0];
    const cfg = COUNTRY_SEO_CONFIGS[code];
    const synced = globalRatesMap[code];

    let base24k = 76.93;
    let baseSilver = 0.92;
    let symbol = item?.symbol || "$";
    let currencyCode = item?.currency || "USD";
    let name = item?.name || cfg?.name || code;
    let flag = item?.flag || cfg?.flag || "🌐";

    if (code === "US") {
      base24k = typeof synced?.rates?.["24k"] === "number" && synced.rates["24k"] > 0
        ? synced.rates["24k"]
        : (cfg?.rates?.["24k"] || 119.64);
      baseSilver = typeof synced?.rates?.silver === "number" && synced.rates.silver > 0
        ? synced.rates.silver
        : (cfg?.rates?.silver || 1.32);
    } else if (code === "BD") {
      base24k = bdSyncData.rates["24k"]?.pricePerGram || 15685;
      baseSilver = bdSyncData.rates["silver"]?.pricePerGram || 180;
    } else if (code === "IN") {
      base24k = indiaSyncData.rates["24k"]?.pricePerGram || 6742.50;
      baseSilver = indiaSyncData.rates["silver"]?.pricePerGram || 85.50;
    } else if (synced && synced.rates) {
      base24k = typeof synced.rates["24k"] === "number" ? synced.rates["24k"] : (cfg?.rates?.["24k"] || 119.64);
      baseSilver = typeof synced.rates.silver === "number" ? synced.rates.silver : (cfg?.rates?.silver || 1.32);
    } else if (cfg && cfg.rates) {
      base24k = cfg.rates["24k"];
      baseSilver = cfg.rates.silver;
    }

    return {
      code,
      name,
      flag,
      base24k,
      baseSilver,
      symbol,
      currencyCode
    };
  };

  // Selected Country Info & Rates
  const activeCountryInfo = useMemo(() => {
    const item = supportedDropdownCountries.find(c => c.code === selectedCountryCode) || supportedDropdownCountries[0];
    const cfg = COUNTRY_SEO_CONFIGS[selectedCountryCode];
    const synced = globalRatesMap[selectedCountryCode];
    const usSync = globalRatesMap["US"];

    let base24k = 119.64;
    let baseSilver = 1.32;
    let symbol = item.symbol;
    let currencyCode = item.currency;

    if (selectedCountryCode === "US") {
      base24k = typeof usSync?.rates?.["24k"] === "number" && usSync.rates["24k"] > 0
        ? usSync.rates["24k"]
        : (cfg?.rates?.["24k"] || 119.64);
      baseSilver = typeof usSync?.rates?.silver === "number" && usSync.rates.silver > 0
        ? usSync.rates.silver
        : (cfg?.rates?.silver || 1.32);
    } else if (selectedCountryCode === "BD") {
      base24k = bdSyncData.rates["24k"]?.pricePerGram || 15685;
      baseSilver = bdSyncData.rates["silver"]?.pricePerGram || 180;
    } else if (selectedCountryCode === "IN") {
      base24k = indiaSyncData.rates["24k"]?.pricePerGram || 6742.50;
      baseSilver = indiaSyncData.rates["silver"]?.pricePerGram || 85.50;
    } else if (synced && synced.rates) {
      base24k = typeof synced.rates["24k"] === "number" ? synced.rates["24k"] : (cfg?.rates?.["24k"] || 119.64);
      baseSilver = typeof synced.rates.silver === "number" ? synced.rates.silver : (cfg?.rates?.silver || 1.32);
    } else if (cfg && cfg.rates) {
      base24k = cfg.rates["24k"];
      baseSilver = cfg.rates.silver;
    }

    return {
      ...item,
      base24k,
      baseSilver,
      symbol,
      currencyCode
    };
  }, [selectedCountryCode, supportedDropdownCountries, globalRatesMap, bdSyncData, indiaSyncData]);

  // Spot Gold (XAU/USD) and Silver (XAG/USD) Benchmark data for Hero Showcase Card
  // Professionally and dynamically derived directly from the USA gold price (globalRatesMap['US'])
  const spotGoldData = useMemo(() => {
    const usSync = globalRatesMap["US"];
    const usCfg = COUNTRY_SEO_CONFIGS["US"];

    // Base 24K pure gold price per gram in USD
    const baseGram = typeof usSync?.rates?.["24k"] === "number" && usSync.rates["24k"] > 0
      ? usSync.rates["24k"]
      : (usCfg?.rates?.["24k"] || 119.64);

    // Base silver price per gram in USD
    const baseSilver = typeof usSync?.rates?.silver === "number" && usSync.rates.silver > 0
      ? usSync.rates.silver
      : (usCfg?.rates?.silver || 1.32);

    const changePct = usSync?.rates?.changePct || "0.00%";
    const isUp = usSync?.rates?.isUp !== undefined ? usSync.rates.isUp : true;

    // Standard International Conversion: 1 Troy Ounce = 31.1034768 grams
    const spotOunce = baseGram * 31.1034768;
    const spotSilverOunce = baseSilver * 31.1034768;
    const spotTola = baseGram * 11.6638038;
    const spotKg = baseGram * 1000;

    const pctNum = Math.abs(parseFloat(changePct.replace(/[^0-9.-]/g, "")) || 0);
    const changeVal = spotOunce * (pctNum / 100);
    const dayLow = spotOunce * (1 - Math.max(0.0035, (pctNum / 100) * 1.2));
    const dayHigh = spotOunce * (1 + Math.max(0.0035, (pctNum / 100) * 1.2));

    return {
      baseGram,
      baseSilver,
      spotOunce,
      spotSilverOunce,
      spotTola,
      spotKg,
      dayLow,
      dayHigh,
      changePct,
      changeVal,
      isUp,
      tickStatus: isUp ? ("up" as const) : ("down" as const)
    };
  }, [globalRatesMap]);

  // Dynamic spot gold metrics derived from live central market data for the hero section
  const spotMetrics = useMemo(() => {
    const usData = globalRatesMap["US"];
    const rate24k = typeof usData?.rates?.["24k"] === "number" && usData.rates["24k"] > 0
      ? usData.rates["24k"]
      : 119.64;

    // 1 Troy Ounce = 31.1034768 grams
    const spotGoldPriceOz = rate24k * 31.1034768;
    const spotGram24k = rate24k;
    // 1 Tola = 11.6638 grams
    const spotTola = rate24k * 11.6638;
    const spotSilver = typeof usData?.rates?.silver === "number" && usData.rates.silver > 0
      ? usData.rates.silver
      : 41.06;

    const rawChangePct = usData?.rates?.changePct || "-1.71%";
    const isSpotUp = usData?.rates?.isUp !== undefined ? usData.rates.isUp : false;
    const cleanPctNum = Math.abs(parseFloat(rawChangePct.replace(/[^0-9.-]/g, "")) || 1.71);
    const spotChangePct = `${isSpotUp ? "+" : "-"}${cleanPctNum.toFixed(2)}%`;
    const diffDollar = spotGoldPriceOz * (cleanPctNum / 100);
    const spotChangeDollarText = `${isSpotUp ? "+$" : "-$"}${diffDollar.toFixed(2)}`;

    // 24h Low & High based on standard benchmark spread (~2%)
    const spotLow24h = spotGoldPriceOz * 0.9795;
    const spotHigh24h = spotGoldPriceOz * 1.0205;
    const rangeSpan = spotHigh24h - spotLow24h;
    const spotRangePercent = rangeSpan > 0 ? Math.min(100, Math.max(10, ((spotGoldPriceOz - spotLow24h) / rangeSpan) * 100)) : 52;

    return {
      spotGoldPriceOz,
      spotGram24k,
      spotTola,
      spotSilver,
      spotChangePct,
      isSpotUp,
      spotChangeDollarText,
      spotLow24h,
      spotHigh24h,
      spotRangePercent
    };
  }, [globalRatesMap]);

  // Live USA Rates shortcut for Hero showcase
  const usaRatesShortcut = useMemo(() => {
    const usSync = globalRatesMap["US"];
    const usCfg = COUNTRY_SEO_CONFIGS["US"];

    const p24k = typeof usSync?.rates?.["24k"] === "number" && usSync.rates["24k"] > 0
      ? usSync.rates["24k"]
      : (usCfg?.rates?.["24k"] || 119.64);

    const p22k = typeof usSync?.rates?.["22k"] === "number" && usSync.rates["22k"] > 0
      ? usSync.rates["22k"]
      : (usCfg?.rates?.["22k"] || Number((p24k * (22 / 24)).toFixed(2)));

    const p21k = typeof usSync?.rates?.["21k"] === "number" && usSync.rates["21k"] > 0
      ? usSync.rates["21k"]
      : (usCfg?.rates?.["21k"] || Number((p24k * (21 / 24)).toFixed(2)));

    const p18k = typeof usSync?.rates?.["18k"] === "number" && usSync.rates["18k"] > 0
      ? usSync.rates["18k"]
      : (usCfg?.rates?.["18k"] || Number((p24k * (18 / 24)).toFixed(2)));

    const p14k = typeof usSync?.rates?.["14k"] === "number" && usSync.rates["14k"] > 0
      ? usSync.rates["14k"]
      : Number((p24k * (14 / 24)).toFixed(2));

    const changePct = usSync?.rates?.changePct || usCfg?.rates?.changePct || "0.00%";
    const isUp = usSync?.rates?.isUp !== undefined ? usSync.rates.isUp : true;

    return {
      p24k,
      p22k,
      p21k,
      p18k,
      p14k,
      changePct,
      isUp,
      oz24k: p24k * 31.1034768,
      oz22k: p22k * 31.1034768,
      oz21k: p21k * 31.1034768,
      oz18k: p18k * 31.1034768,
      oz14k: p14k * 31.1034768,
    };
  }, [globalRatesMap]);

  // 6 Cards Data for Hero Section matching User's demo image
  // Synchronized 100% with the live USA row in Live International Gold Rates table!
  const heroDemoCards = useMemo(() => {
    // Find the live USA market row from liveCountryMarkets
    const usaMarket = liveCountryMarkets.find((m) => m.code === "US" || m.id === "usa");

    // 1. Live 24K Gold Price per Gram in USD - directly matching the table
    const g24Price = usaMarket 
      ? usaMarket.currentGram 
      : (typeof usaRatesShortcut?.p24k === "number" ? usaRatesShortcut.p24k : 141.01);

    // 2. Live 24K Gold Price per Ounce in USD - exactly g24Price * 31.1034768 matching the table's Ounce column
    const ozGoldPrice = g24Price * 31.1034768;

    // 3. Live 22K and 21K Gold Prices per Gram derived from 24K
    const g22Price = Number((g24Price * (22 / 24)).toFixed(2));
    const g21Price = Number((g24Price * (21 / 24)).toFixed(2));

    // Dynamic movement & trend directly from the live ticking USA row
    const usaBase = usaMarket?.baseGram ?? g24Price;
    const diffGram = g24Price - usaBase;
    const isGoldUp = usaMarket?.tickStatus === "up" 
      ? true 
      : usaMarket?.tickStatus === "down" 
      ? false 
      : diffGram >= 0;

    const tickStatus = usaMarket?.tickStatus ?? "neutral";

    const goldSign = isGoldUp ? "+" : "-";
    const goldArrow = isGoldUp ? "▲" : "▼";
    const absDiffGram = Math.abs(diffGram);
    const absDiffPct = usaBase > 0 ? (absDiffGram / usaBase) * 100 : 0.07;
    const goldPctStr = `${goldSign}${absDiffPct.toFixed(2)}%`;

    const g24Change = absDiffGram > 0.001 ? absDiffGram : 0.10;
    const ozGoldChange = g24Change * 31.1034768;
    const g22Change = g24Change * (22 / 24);
    const g21Change = g24Change * (21 / 24);

    // Silver rates (matching live movements)
    const baseSilver = typeof spotGoldData?.baseSilver === "number" ? spotGoldData.baseSilver : 1.32;
    const pctSilver = 0.35;
    const silverIsUp = false;
    const silverSign = silverIsUp ? "+" : "-";
    const silverArrow = silverIsUp ? "▲" : "▼";
    const silverPctStr = `${silverSign}${pctSilver.toFixed(2)}%`;
    const ozSilverPrice = baseSilver * 31.1034768;
    const ozSilverChange = ozSilverPrice * (pctSilver / 100);
    const gSilverPrice = baseSilver;
    const gSilverChange = gSilverPrice * (pctSilver / 100);

    return [
      {
        id: "oz-gold",
        title: "24K Gold (1 Ounce)",
        seoTitle: "Live 24K Gold Price per 1 Ounce in USD",
        coinType: "gold" as const,
        price: ozGoldPrice.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        changeVal: `${goldSign}${ozGoldChange.toFixed(2)}`,
        changePct: goldPctStr,
        isUp: isGoldUp,
        arrow: goldArrow,
        tickStatus,
      },
      {
        id: "g24-gold",
        title: "24K Gold (1 Gram)",
        seoTitle: "Live 24K Pure Gold Rate per 1 Gram in USD",
        coinType: "gold" as const,
        price: g24Price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        changeVal: `${goldSign}${g24Change.toFixed(2)}`,
        changePct: goldPctStr,
        isUp: isGoldUp,
        arrow: goldArrow,
        tickStatus,
      },
      {
        id: "g22-gold",
        title: "22K Gold (1 Gram)",
        seoTitle: "Live 22K Gold Rate per 1 Gram in USD",
        coinType: "gold" as const,
        price: g22Price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        changeVal: `${goldSign}${g22Change.toFixed(2)}`,
        changePct: goldPctStr,
        isUp: isGoldUp,
        arrow: goldArrow,
        tickStatus,
      },
      {
        id: "g21-gold",
        title: "21K Gold (1 Gram)",
        seoTitle: "Live 21K Gold Rate per 1 Gram in USD",
        coinType: "gold" as const,
        price: g21Price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        changeVal: `${goldSign}${g21Change.toFixed(2)}`,
        changePct: goldPctStr,
        isUp: isGoldUp,
        arrow: goldArrow,
        tickStatus,
      },
      {
        id: "oz-silver",
        title: "Silver (1 Ounce)",
        seoTitle: "Live Silver Spot Price per 1 Ounce in USD",
        coinType: "silver" as const,
        price: ozSilverPrice.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        changeVal: `${silverSign}${ozSilverChange.toFixed(2)}`,
        changePct: silverPctStr,
        isUp: silverIsUp,
        arrow: silverArrow,
        tickStatus: "neutral" as const,
      },
      {
        id: "g-silver",
        title: "Silver (1 Gram)",
        seoTitle: "Live Silver Price per 1 Gram in USD",
        coinType: "silver" as const,
        price: gSilverPrice.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        changeVal: `${silverSign}${gSilverChange.toFixed(2)}`,
        changePct: silverPctStr,
        isUp: silverIsUp,
        arrow: silverArrow,
        tickStatus: "neutral" as const,
      },
    ];
  }, [liveCountryMarkets, usaRatesShortcut, spotGoldData]);

  // Rates Table calculation for selected country
  const liveTableRates = useMemo(() => {
    const { base24k, baseSilver, symbol } = activeCountryInfo;
    const isUS = selectedCountryCode === "US";
    const usSync = globalRatesMap["US"];

    const usChange = usSync?.rates?.changePct || "0.00%";
    const usIsUp = usSync?.rates?.isUp !== undefined ? usSync.rates.isUp : true;

    const p22Rate = (isUS && typeof usSync?.rates?.["22k"] === "number" && usSync.rates["22k"] > 0)
      ? usSync.rates["22k"]
      : (base24k * (22 / 24));
    const p21Rate = (isUS && typeof usSync?.rates?.["21k"] === "number" && usSync.rates["21k"] > 0)
      ? usSync.rates["21k"]
      : (base24k * (21 / 24));
    const p18Rate = (isUS && typeof usSync?.rates?.["18k"] === "number" && usSync.rates["18k"] > 0)
      ? usSync.rates["18k"]
      : (base24k * (18 / 24));
    const p14Rate = base24k * (14 / 24);

    const countryChange = globalRatesMap[selectedCountryCode]?.rates?.changePct || "0.00%";
    const countryIsUp = globalRatesMap[selectedCountryCode]?.rates?.isUp !== undefined
      ? globalRatesMap[selectedCountryCode].rates.isUp
      : true;

    const purities = [
      {
        purity: "24K (999)",
        gram: base24k,
        tenGram: base24k * 10,
        tola: base24k * 11.6638038,
        ounce: base24k * 31.1034768,
        change: isUS ? usChange : countryChange,
        isUp: isUS ? usIsUp : countryIsUp
      },
      {
        purity: "22K (916)",
        gram: p22Rate,
        tenGram: p22Rate * 10,
        tola: p22Rate * 11.6638038,
        ounce: p22Rate * 31.1034768,
        change: isUS ? usChange : countryChange,
        isUp: isUS ? usIsUp : countryIsUp
      },
      {
        purity: "21K (875)",
        gram: p21Rate,
        tenGram: p21Rate * 10,
        tola: p21Rate * 11.6638038,
        ounce: p21Rate * 31.1034768,
        change: isUS ? usChange : countryChange,
        isUp: isUS ? usIsUp : countryIsUp
      },
      {
        purity: "18K (750)",
        gram: p18Rate,
        tenGram: p18Rate * 10,
        tola: p18Rate * 11.6638038,
        ounce: p18Rate * 31.1034768,
        change: isUS ? usChange : countryChange,
        isUp: isUS ? usIsUp : countryIsUp
      },
      {
        purity: "14K (585)",
        gram: p14Rate,
        tenGram: p14Rate * 10,
        tola: p14Rate * 11.6638038,
        ounce: p14Rate * 31.1034768,
        change: isUS ? usChange : countryChange,
        isUp: isUS ? usIsUp : countryIsUp
      },
      {
        purity: "Silver (999)",
        gram: baseSilver,
        tenGram: baseSilver * 10,
        tola: baseSilver * 11.6638038,
        ounce: baseSilver * 31.1034768,
        change: "0.00%",
        isUp: true
      }
    ];

    const formatNum = (num: number) => {
      return `${symbol}${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    return purities.map(p => ({
      ...p,
      gramStr: formatNum(p.gram),
      tenGramStr: formatNum(p.tenGram),
      tolaStr: formatNum(p.tola),
      ounceStr: formatNum(p.ounce),
    }));
  }, [activeCountryInfo, selectedCountryCode, globalRatesMap]);

  // Sidebar dynamic calculator calculation
  const sidebarCalcResult = useMemo(() => {
    const info = getCountryRateInfo(calcCountryCode);
    let ratePerGram = info.base24k;

    if (calcPurityVal === "22k") ratePerGram = info.base24k * (22 / 24);
    else if (calcPurityVal === "21k") ratePerGram = info.base24k * (21 / 24);
    else if (calcPurityVal === "18k") ratePerGram = info.base24k * (18 / 24);
    else if (calcPurityVal === "14k") ratePerGram = info.base24k * (14 / 24);
    else if (calcPurityVal === "silver") ratePerGram = info.baseSilver;

    let grams = Math.max(0.01, calcWeightVal);
    if (calcUnitVal === "Ounce") grams = calcWeightVal * 31.1035;
    else if (calcUnitVal === "Tola") grams = calcWeightVal * 11.6638;
    else if (calcUnitVal === "Kilogram") grams = calcWeightVal * 1000;

    const total = grams * ratePerGram;
    const dec = info.currencyCode === "KWD" || info.currencyCode === "BHD" || info.currencyCode === "OMR" ? 3 : 2;
    return {
      formatted: `${info.symbol}${total.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })}`,
      currency: info.currencyCode,
      countryName: info.name
    };
  }, [calcCountryCode, calcWeightVal, calcUnitVal, calcPurityVal, supportedDropdownCountries, globalRatesMap, bdSyncData, indiaSyncData]);

  // Trend chart dynamic calculation matching CountryGoldPricePage
  const getTrendUnitMult = (unit: string) => {
    if (unit === "Gram") return 1;
    if (unit === "Oz") return 31.1034768;
    if (unit === "Vori" || unit === "Tola") return 11.6638038;
    if (unit === "KG") return 1000;
    return 1;
  };

  const trendCountryRates = useMemo(() => {
    const info = getCountryRateInfo(trendCountryCode);
    const synced = globalRatesMap[trendCountryCode];

    let r24k = info.base24k;
    let rSilver = info.baseSilver;

    if (trendCountryCode === "BD") {
      r24k = Number(synced?.rates?.["24k"] || bdSyncData.rates["24k"]?.pricePerGram || 15685);
      rSilver = Number(synced?.rates?.silver || bdSyncData.rates["silver"]?.pricePerGram || 180);
    } else if (trendCountryCode === "IN") {
      r24k = Number(synced?.rates?.["24k"] || indiaSyncData.rates["24k"]?.pricePerGram || 6742.50);
      rSilver = Number(synced?.rates?.silver || indiaSyncData.rates["silver"]?.pricePerGram || 85.50);
    } else if (synced?.rates?.["24k"] && typeof synced.rates["24k"] === "number" && synced.rates["24k"] > 0) {
      r24k = Number(synced.rates["24k"]);
      rSilver = Number(synced.rates.silver || r24k * 0.011);
    }

    const r22k = (trendCountryCode === "BD" || trendCountryCode === "IN") && synced?.rates?.["22k"]
      ? Number(synced.rates["22k"])
      : trendCountryCode === "BD" && bdSyncData.rates["22k"]?.pricePerGram 
      ? bdSyncData.rates["22k"].pricePerGram 
      : trendCountryCode === "IN" && indiaSyncData.rates["22k"]?.pricePerGram
      ? indiaSyncData.rates["22k"].pricePerGram
      : (synced?.rates?.["22k"] || parseFloat((r24k * (22 / 24)).toFixed(2)));

    const r21k = trendCountryCode === "BD" && synced?.rates?.["21k"]
      ? Number(synced.rates["21k"])
      : trendCountryCode === "BD" && bdSyncData.rates["21k"]?.pricePerGram 
      ? bdSyncData.rates["21k"].pricePerGram 
      : (synced?.rates?.["21k"] || parseFloat((r24k * (21 / 24)).toFixed(2)));

    const r18k = (trendCountryCode === "BD" || trendCountryCode === "IN") && synced?.rates?.["18k"]
      ? Number(synced.rates["18k"])
      : trendCountryCode === "BD" && bdSyncData.rates["18k"]?.pricePerGram 
      ? bdSyncData.rates["18k"].pricePerGram 
      : trendCountryCode === "IN" && indiaSyncData.rates["18k"]?.pricePerGram
      ? indiaSyncData.rates["18k"].pricePerGram
      : (synced?.rates?.["18k"] || parseFloat((r24k * (18 / 24)).toFixed(2)));

    return {
      "24k": r24k,
      "22k": r22k,
      "21k": r21k,
      "18k": r18k,
      silver: rSilver,
      symbol: info.symbol,
      currencyCode: info.currencyCode,
      name: info.name,
      flag: info.flag
    };
  }, [trendCountryCode, supportedDropdownCountries, globalRatesMap, bdSyncData, indiaSyncData]);

  const activeTrendGramRate = (trendCountryRates[trendKarat] !== undefined)
    ? Number(trendCountryRates[trendKarat])
    : Number(trendCountryRates["24k"]);

  const activeTrendCurrentPrice = activeTrendGramRate * getTrendUnitMult(trendUnit);

  const formatTrendVal = (val: number, forceDecimals?: number) => {
    const decimals = forceDecimals !== undefined 
      ? forceDecimals 
      : (trendCountryCode === "BD" ? 0 : (val >= 1000 ? (val % 1 === 0 ? 0 : 2) : 2));
    return val.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const displayTrendPrice = (val: number, forceDecimals?: number) => {
    return `${trendCountryRates.symbol}${formatTrendVal(val, forceDecimals)}`;
  };

  // Generate unified smooth high-density chart points for ANY selected country synced with live rates & countryHistoryLog
  const trendChartData = useMemo(() => {
    return getCountryGoldChartDataPoints({
      countryCode: trendCountryCode,
      timeframe: trendTimeframe,
      live24k: Number(trendCountryRates["24k"]) || 119.64,
      activeGramRate: activeTrendGramRate,
      unitMult: getTrendUnitMult(trendUnit),
    });
  }, [trendCountryCode, trendTimeframe, trendCountryRates, activeTrendGramRate, trendUnit, countryHistoryLog]);

  const activeTrendHoverPoint = trendHoverIndex !== null && trendChartData[trendHoverIndex] ? trendChartData[trendHoverIndex] : trendChartData[trendChartData.length - 1];

  // Dynamic Y-axis min/max calculation so the curve is beautifully centered with zero wasted vertical space
  const trendRawIndices = trendChartData.map((d) => d.rawIndex);
  const trendMinRaw = Math.min(...trendRawIndices);
  const trendMaxRaw = Math.max(...trendRawIndices);
  const trendRawSpan = Math.max(0.01, trendMaxRaw - trendMinRaw);
  const trendPadSpan = Math.max(trendRawSpan * 0.04, trendMaxRaw * 0.0015);
  const trendMinYIndex = trendMinRaw - trendPadSpan;
  const trendMaxYIndex = trendMaxRaw + trendPadSpan;

  // Optimized SVG dimensions: 700x270 gives clear aspect ratio on both mobile and desktop
  const trendSvgWidth = 700;
  const trendSvgHeight = 270;
  const trendPaddingLeft = 66;
  const trendPaddingRight = 16;
  const trendPaddingTop = 18;
  const trendPaddingBottom = 34;
  const trendChartWidth = trendSvgWidth - trendPaddingLeft - trendPaddingRight;
  const trendChartHeight = trendSvgHeight - trendPaddingTop - trendPaddingBottom;

  // 5 evenly spaced Y-axis ticks across the dynamic data range
  const trendYAxisTicks = [
    trendMaxRaw,
    trendMaxRaw - trendRawSpan * 0.25,
    trendMaxRaw - trendRawSpan * 0.50,
    trendMaxRaw - trendRawSpan * 0.75,
    trendMinRaw,
  ];

  const trendSvgCoords = trendChartData.map((d, i) => {
    const x = trendPaddingLeft + (i / Math.max(1, trendChartData.length - 1)) * trendChartWidth;
    const y = trendPaddingTop + trendChartHeight * (1 - (d.rawIndex - trendMinYIndex) / (trendMaxYIndex - trendMinYIndex));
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

  const trendCurvePathD = buildSmoothSvgPath(trendSvgCoords);
  const trendAreaPathD = buildSmoothAreaPath(trendSvgCoords, trendPaddingTop + trendChartHeight);
  const trendActiveCoord = trendHoverIndex !== null && trendSvgCoords[trendHoverIndex] ? trendSvgCoords[trendHoverIndex] : trendSvgCoords[trendSvgCoords.length - 1];

  const handleTrendChartMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const idx = Math.round(pct * (trendChartData.length - 1));
    setTrendHoverIndex(idx);
  };

  // Dynamic Annual Performance Data (2011 - 2026) - 100% matched to benchmark screenshot with live price updates
  const annualPerformance = useMemo(() => {
    const baseRows = [
      { year: "2011", usd: 10.1, aud: 10.2, cad: 13.5, chf: 11.2, cny: 5.9, eur: 14.2, gbp: 10.5, inr: 31.1, jpy: 4.5 },
      { year: "2012", usd: 7.0, aud: 5.4, cad: 4.3, chf: 4.2, cny: 6.2, eur: 4.9, gbp: 2.2, inr: 10.3, jpy: 20.7 },
      { year: "2013", usd: -28.3, aud: -16.2, cad: -23.0, chf: -30.1, cny: -30.2, eur: -31.2, gbp: -29.4, inr: -18.7, jpy: -12.8 },
      { year: "2014", usd: -1.5, aud: 7.7, cad: 7.9, chf: 9.9, cny: 1.2, eur: 12.1, gbp: 5.0, inr: 0.8, jpy: 12.3 },
      { year: "2015", usd: -10.4, aud: 0.4, cad: 7.5, chf: -9.9, cny: -6.2, eur: -0.3, gbp: -5.2, inr: -5.9, jpy: -10.1 },
      { year: "2016", usd: 9.1, aud: 10.5, cad: 5.9, chf: 10.8, cny: 16.8, eur: 12.4, gbp: 30.2, inr: 11.9, jpy: 5.8 },
      { year: "2017", usd: 13.6, aud: 4.6, cad: 6.0, chf: 8.1, cny: 6.4, eur: -1.0, gbp: 3.2, inr: 6.4, jpy: 8.9 },
      { year: "2018", usd: -2.1, aud: 8.5, cad: 6.3, chf: -1.2, cny: 3.5, eur: 2.7, gbp: 3.8, inr: 6.6, jpy: -4.7 },
      { year: "2019", usd: 18.9, aud: 19.3, cad: 13.0, chf: 17.1, cny: 20.3, eur: 22.7, gbp: 14.2, inr: 21.6, jpy: 17.7 },
      { year: "2020", usd: 24.6, aud: 13.6, cad: 22.2, chf: 14.0, cny: 16.9, eur: 14.4, gbp: 20.9, inr: 27.9, jpy: 18.5 },
      { year: "2021", usd: -3.5, aud: 2.2, cad: -4.1, chf: -2.0, cny: -6.1, eur: 2.9, gbp: -2.5, inr: -1.6, jpy: 7.5 },
      { year: "2022", usd: -0.3, aud: 6.5, cad: 6.9, chf: 1.0, cny: 8.3, eur: 6.0, gbp: 11.8, inr: 10.7, jpy: 13.4 },
      { year: "2023", usd: 12.8, aud: 12.6, cad: 9.9, chf: 2.4, cny: 15.7, eur: 8.7, gbp: 6.6, inr: 13.4, jpy: 21.6 },
      { year: "2024", usd: 26.3, aud: 38.3, cad: 37.1, chf: 35.9, cny: 30.3, eur: 34.2, gbp: 28.2, inr: 29.8, jpy: 40.9 },
      { year: "2025", usd: 66.5, aud: 53.7, cad: 58.3, chf: 45.1, cny: 59.7, eur: 46.6, gbp: 54.7, inr: 74.7, jpy: 65.5 },
    ];

    // Dynamic 2026 adjustment tied to live spot price movement
    const spotShift = ((spotMetrics.spotGoldPriceOz - 4385.28) / 4385.28) * 100;
    const r1 = (val: number) => Number(val.toFixed(1));

    const row2026 = {
      year: "2026",
      usd: r1(-5.1 + spotShift),
      aud: r1(-9.0 + spotShift * 0.95),
      cad: r1(-3.3 + spotShift * 1.02),
      chf: r1(-2.6 + spotShift * 0.92),
      cny: r1(-9.5 + spotShift * 0.98),
      eur: r1(-0.9 + spotShift * 1.05),
      gbp: r1(-5.3 + spotShift * 1.01),
      inr: r1(-0.4 + spotShift * 0.97),
      jpy: r1(-4.6 + spotShift * 1.08),
    };

    const allRows = [...baseRows, row2026];
    const currencies = ["usd", "aud", "cad", "chf", "cny", "eur", "gbp", "inr", "jpy"] as const;
    const avg: Record<string, number> = {};
    currencies.forEach((c) => {
      const sum = allRows.reduce((acc, r) => acc + (r[c] as number), 0);
      avg[c] = Number((sum / allRows.length).toFixed(1));
    });

    return { rows: allRows, average: avg };
  }, [spotMetrics.spotGoldPriceOz]);

  const performanceLiveDateStr = useMemo(() => {
    try {
      return new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Friday, November 6, 2026";
    }
  }, []);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const sidebarFaqs = [
    {
      q: "What is the difference between 24K and 22K gold?",
      a: "24K is 99.9% pure gold, making it softer and ideal for investment bars. 22K contains 91.6% gold alloyed with other metals, giving it the durability needed for jewelry."
    },
    {
      q: "How frequently are spot prices updated?",
      a: "Spot prices are updated continuously during market trading hours tracking global bullion exchanges like COMEX, LBMA, and local jewelry trade associations."
    },
    {
      q: "What is the standard weight of 1 Tola?",
      a: "1 Tola is equal to exactly 11.6638 grams (or approximately 3/8 troy ounce), traditionally used in South Asian and Gulf bullion markets."
    }
  ];

  const bdRates = bdSyncData.rates;

  const tableData = useMemo(() => {
    const bd = bdSyncData.rates;
    const ind = indiaSyncData.rates;

    const rawList = [
      { country: "United States", flag: "🇺🇸", code: "US", symbol: "$" },
      { country: "UAE (Dubai)", flag: "🇦🇪", code: "AE", symbol: "AED " },
      { country: "Saudi Arabia", flag: "🇸🇦", code: "SA", symbol: "SAR " },
      { country: "India", flag: "🇮🇳", code: "IN", symbol: "₹" },
      { country: "United Kingdom", flag: "🇬🇧", code: "GB", symbol: "£" },
      { country: "Bangladesh", flag: "🇧🇩", code: "BD", symbol: "৳" },
      { country: "Canada", flag: "🇨🇦", code: "CA", symbol: "CAD $" },
      { country: "Australia", flag: "🇦🇺", code: "AU", symbol: "AUD $" },
      { country: "Singapore", flag: "🇸🇬", code: "SG", symbol: "SGD $" },
      { country: "Malaysia", flag: "🇲🇾", code: "MY", symbol: "RM " },
      { country: "Pakistan", flag: "🇵🇰", code: "PK", symbol: "Rs " },
      { country: "Qatar", flag: "🇶🇦", code: "QA", symbol: "QAR " },
      { country: "Kuwait", flag: "🇰🇼", code: "KW", symbol: "KWD " },
      { country: "Oman", flag: "🇴🇲", code: "OM", symbol: "OMR " },
      { country: "Bahrain", flag: "🇧🇭", code: "BH", symbol: "BHD " },
      { country: "Japan", flag: "🇯🇵", code: "JP", symbol: "¥ " },
    ];

    return rawList.map(item => {
      if (item.code === "BD") {
        const p22Gram = bd["22k"]?.pricePerGram || 19125;
        const rawChange = bd["22k"]?.changePercentage || "0.80%";
        const bnToEnMap: Record<string, string> = {
          '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
          '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
        };
        const strChange = String(rawChange || "0.80%");
        let cleanTrend = strChange.replace(/[০-৯]/g, (match) => bnToEnMap[match] || match);
        cleanTrend = cleanTrend.replace(/%+$/, '').trim();
        if (!cleanTrend) cleanTrend = "0.80";
        const formattedTrend = `${cleanTrend}%`;

        return {
          country: item.country,
          flag: item.flag,
          code: item.code,
          price24k: `${bd["24k"]?.pricePerGram?.toLocaleString("en-US") || "0"} ৳`,
          price22k: `${p22Gram.toLocaleString("en-US")} ৳`,
          price21k: `${bd["21k"]?.pricePerGram?.toLocaleString("en-US") || "0"} ৳`,
          price18k: `${bd["18k"]?.pricePerGram?.toLocaleString("en-US") || "0"} ৳`,
          silver: `${bd["silver"]?.pricePerGram?.toLocaleString("en-US") || "0"} ৳`,
          trend: formattedTrend,
          isUp: bd["22k"]?.isUp ?? true,
        };
      }

      if (item.code === "IN") {
        const p24 = ind["24k"]?.pricePerGram || 14306.6;
        const p21 = parseFloat((p24 * (21 / 24)).toFixed(2));
        return {
          country: item.country,
          flag: item.flag,
          code: item.code,
          price24k: `₹${(ind["24k"]?.pricePerGram || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          price22k: `₹${(ind["22k"]?.pricePerGram || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          price21k: `₹${p21.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          price18k: `₹${(ind["18k"]?.pricePerGram || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          silver: `₹${(ind["silver"]?.pricePerGram || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          trend: ind["24k"]?.changePct || "0.00%",
          isUp: ind["24k"]?.isUp ?? true,
        };
      }

      const globalDetail = globalRatesMap[item.code];
      const cfg = COUNTRY_SEO_CONFIGS[item.code];
      const rates = globalDetail ? globalDetail.rates : (cfg ? cfg.rates : { "24k": 75, "22k": 69, "21k": 65, "18k": 56, silver: 0.9, changePct: "+0.3%", isUp: true });
      const sym = cfg ? cfg.currencySymbol : item.symbol;

      const getNum = (v: any): number => {
        if (typeof v === "number") return v;
        if (v && typeof v === "object" && typeof v.pricePerGram === "number") return v.pricePerGram;
        return 0;
      };

      const p24 = getNum(rates?.["24k"]);
      const p22 = getNum(rates?.["22k"]);
      const p21 = getNum(rates?.["21k"]);
      const p18 = getNum(rates?.["18k"]);
      const pSil = getNum(rates?.silver);

      const changePct = rates?.changePct || (rates?.["22k"] && typeof rates["22k"] === "object" ? `${rates["22k"].changePercentage}%` : "+0.3%");
      const isUp = typeof rates?.isUp === "boolean" ? rates.isUp : true;

      return {
        country: item.country,
        flag: item.flag,
        code: item.code,
        price24k: `${sym}${p24.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        price22k: `${sym}${p22.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        price21k: `${sym}${p21.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        price18k: `${sym}${p18.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        silver: `${sym}${pSil.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        trend: changePct,
        isUp,
      };
    });
  }, [bdSyncData, indiaSyncData, globalRatesMap]);

  const navigateToCountryScreen = (code: string) => {
    const map: Record<string, string> = {
      BD: "bangladesh",
      IN: "india",
      US: "usa",
      AE: "uae",
      SA: "saudi_arabia",
      GB: "uk",
      CA: "canada",
      AU: "australia",
      SG: "singapore",
      MY: "malaysia",
      PK: "pakistan",
      QA: "qatar",
      KW: "kuwait",
      OM: "oman",
      BH: "bahrain",
      JP: "japan"
    };
    onNavigateToScreen(map[code] || "countries");
  };

  const filteredTable = tableData.filter(item => 
    item.country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-[#F8FAFC] dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 min-h-screen font-sans selection:bg-[#c8a23b]/20 pb-16 md:pb-0 w-full overflow-x-hidden">
      
      {/* Top Header */}
      <HeaderNavbar 
        activeScreen="prices" 
        onNavigateToScreen={onNavigateToScreen} 
        onSearch={setSearchQuery} 
      />

      <main className="w-full max-w-[1440px] mx-auto pb-20 sm:pb-24 space-y-2.5 sm:space-y-5 px-3 sm:px-6 lg:px-8 pt-1.5 sm:pt-4">
        
        {/* Hero Section - Clean Architectural Editorial Banner */}
        <section aria-label="Live Gold Market Overview" className="w-full">
          <div className="relative rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-gradient-to-br from-white via-[#fcfbf7] to-[#f4efe1]/85 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 shadow-xs overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(200,162,59,0.12),transparent_68%)]"
            />

            <div className="relative px-4 py-4 sm:px-7 sm:py-5 lg:px-9 lg:py-6">
              {/* Editorial Headline & Natural SEO Hero Copy */}
              <div className="max-w-4xl space-y-1.5 sm:space-y-2">
                {/* Display Headline */}
                <h1 className="font-['Outfit',sans-serif] text-xl sm:text-3xl lg:text-[2.3rem] font-extrabold text-[#0b1c30] dark:text-white tracking-[-0.03em] leading-[1.1] [text-wrap:balance]">
                  Track Real-Time Gold Prices{" "}
                  <span className="bg-gradient-to-r from-[#8f5e00] via-[#b7791f] to-[#9a6700] dark:from-amber-300 dark:via-amber-400 dark:to-amber-200 bg-clip-text text-transparent">
                    Worldwide
                  </span>
                </h1>

                {/* Concise Natural Keyword-Integrated Hero Paragraph */}
                <p className="text-xs sm:text-[13.5px] lg:text-[14.5px] text-slate-600 dark:text-zinc-300 leading-relaxed max-w-[78ch] font-normal">
                  Check today&apos;s live gold price and real-time 24K, 22K, 21K, and 18K gold rates per gram, ounce, and tola across global bullion markets—with live price charts, silver rates, and purity calculator tools.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Two-Column Main Content Section */}
        <section id="price-indices-table" className="w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
            
            {/* Left Column: 8 Cols (Live Multi-Country Benchmark Table, Top Markets, Regional Prices, Market Depth Cards) */}
            <div className="lg:col-span-8 space-y-5 sm:space-y-8">
              
              {/* 1. Main Live Multi-Country Dynamic Gold Price Table matching user screenshot */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm overflow-hidden space-y-0">
                
                {/* Header & Controls Bar */}
                <div className="p-3.5 sm:p-6 bg-slate-50/60 dark:bg-zinc-900/60 border-b border-slate-200/80 dark:border-zinc-800">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-black text-[#0b1c30] dark:text-white tracking-tight">
                          Live International Gold Rates
                        </h2>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50">
                          <span aria-hidden="true" className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse"></span>
                          LIVE TICKS
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-300 font-medium mt-1">
                        Real-time spot rates per Gram, Ounce, and Tola with automated multi-market price movements.
                      </p>
                    </div>

                    {/* Quick Search Input */}
                    <div className="relative w-full md:w-64">
                      <label htmlFor="market-search-input" className="sr-only">
                        Search country or currency
                      </label>
                      <Search aria-hidden="true" className="w-4 h-4 text-slate-500 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="market-search-input"
                        type="text"
                        aria-label="Search country or currency"
                        placeholder="Search country or currency..."
                        value={marketSearchQuery}
                        onChange={(e) => setMarketSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-slate-800 dark:text-zinc-100 placeholder-slate-500 dark:placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* The Benchmark Table matching user screenshot layout - No horizontal scrolling on mobile */}
                <div className="w-full overflow-hidden">
                  <table className="w-full text-left border-collapse table-fixed">
                    <thead>
                      <tr className="bg-[#0b1c30] dark:bg-[#071322] text-white border-b-2 border-amber-500/80 text-[12px] xs:text-xs sm:text-sm md:text-base font-extrabold tracking-wide shadow-xs">
                        <th className="py-2.5 sm:py-3 px-2.5 sm:px-4 w-[31%] text-left font-black text-slate-100 dark:text-white tracking-wider">
                          Country
                        </th>
                        <th className="py-2.5 sm:py-3 px-1 sm:px-1.5 text-center w-[23%] font-black text-slate-100 dark:text-white tracking-wider">
                          Gram
                        </th>
                        <th className="py-2.5 sm:py-3 px-1 sm:px-1.5 text-center w-[23%] font-black text-slate-100 dark:text-white tracking-wider">
                          Ounce
                        </th>
                        <th className="py-2.5 sm:py-3 px-1 sm:px-1.5 text-center w-[23%] font-black text-slate-100 dark:text-white tracking-wider">
                          Tola
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs sm:text-sm">
                      {liveCountryMarkets
                        .filter((m) => {
                          if (!marketSearchQuery.trim()) return true;
                          const q = marketSearchQuery.toLowerCase().trim();
                          return (
                            m.country.toLowerCase().includes(q) ||
                            m.currencyName.toLowerCase().includes(q) ||
                            m.currencyCode.toLowerCase().includes(q)
                          );
                        })
                        .slice(0, showAllMarketsList || marketSearchQuery.trim() ? undefined : 15)
                        .map((row) => {
                          const tolaMultiplier = row.code === "BD" ? 11.664 : 11.6638038;
                          const adjGram = row.currentGram;
                          const adjOunce = adjGram * 31.1034768;
                          const adjTola = adjGram * tolaMultiplier;

                          const fmt = (num: number, dec: number) => {
                            const parts = num.toFixed(dec).split(".");
                            parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                            return parts.join(".");
                          };

                          const gramDecimals = row.decimals;
                          const ounceDecimals = 2;
                          const tolaDecimals = row.id === "kuwait" ? 3 : 2;

                          const formattedGram = fmt(adjGram, gramDecimals);
                          const formattedOunce = fmt(adjOunce, ounceDecimals);
                          const formattedTola = fmt(adjTola, tolaDecimals);

                          const isDown = row.tickStatus === "down";
                          const isUp = row.tickStatus === "up";

                          // Style for price badge: clearly enlarged font, rigid dimensions and border-box to prevent any column/row shifts
                          const baseBadge = "inline-flex items-center justify-center w-full max-w-[76px] xs:max-w-[88px] sm:max-w-[120px] h-7 sm:h-8 px-0.5 sm:px-2 rounded-md sm:rounded-lg text-[11px] xs:text-xs sm:text-sm md:text-[15px] font-mono font-black tabular-nums tracking-tight border box-border transition-colors duration-200 truncate select-none leading-none";

                          const badgeOrTextClass = isDown
                            ? `${baseBadge} bg-[#fff0f2] dark:bg-rose-950/70 text-[#be123c] dark:text-rose-300 border-[#fca5a5] dark:border-rose-500/60 shadow-2xs`
                            : isUp
                            ? `${baseBadge} bg-[#eafaf1] dark:bg-emerald-950/70 text-[#15803d] dark:text-emerald-300 border-[#86efac] dark:border-emerald-500/60 shadow-2xs`
                            : `${baseBadge} bg-transparent text-slate-900 dark:text-slate-100 border-transparent`;

                          return (
                            <tr
                              key={row.id}
                              onClick={() => {
                                setSelectedCountryCode(row.code);
                                setTrendCountryCode(row.code);
                                navigateToCountryScreen(row.code);
                              }}
                              className="odd:bg-white even:bg-slate-50/60 dark:odd:bg-zinc-900 dark:even:bg-zinc-800/30 hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer group"
                            >
                              {/* Country Column */}
                              <td className="py-2.5 sm:py-3 px-2.5 sm:px-4 align-middle overflow-hidden whitespace-nowrap">
                                <div className="flex flex-col justify-center min-w-0">
                                  <span className="font-bold text-[#0b1c30] dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors text-xs xs:text-[13px] sm:text-[15px] md:text-base leading-tight truncate">
                                    {row.country}
                                  </span>
                                  <span className="text-[10px] xs:text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-semibold leading-tight truncate mt-0.5">
                                    {row.currencyName}
                                  </span>
                                </div>
                              </td>

                              {/* Gram Column */}
                              <td className="py-2.5 sm:py-3 px-0.5 sm:px-1.5 text-center align-middle whitespace-nowrap">
                                <span className={badgeOrTextClass}>{formattedGram}</span>
                              </td>

                              {/* Ounce Column */}
                              <td className="py-2.5 sm:py-3 px-0.5 sm:px-1.5 text-center align-middle whitespace-nowrap">
                                <span className={badgeOrTextClass}>{formattedOunce}</span>
                              </td>

                              {/* Tola Column */}
                              <td className="py-2.5 sm:py-3 px-0.5 sm:px-1.5 text-center align-middle whitespace-nowrap">
                                <span className={badgeOrTextClass}>{formattedTola}</span>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer */}
                <div className="p-3.5 sm:p-4 bg-slate-50/70 dark:bg-zinc-900/70 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-zinc-300 text-[11px]">
                    <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>Live automated updates: 3 to 10 markets fluctuate dynamically per cycle; stable rates hold for 10–30 seconds.</span>
                  </div>

                  {!marketSearchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setShowAllMarketsList(!showAllMarketsList)}
                      className="px-3.5 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 border border-amber-300 dark:border-amber-500/30 rounded-xl transition-all cursor-pointer"
                    >
                      {showAllMarketsList ? "Show Top 15 Markets" : "View All 21 Global Markets"}
                    </button>
                  )}
                </div>

              </div>

              {/* 2. Gold Spot Price History & Live Trend Chart (Positioned right below Live International Gold Rates) */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm overflow-hidden space-y-0">
                <div className="p-4 sm:p-6 space-y-4">
                  
                  {/* Clean SEO Heading with Live Spot Benchmark Badge */}
                  <div className="pb-3 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-[#0b1c30] dark:text-white tracking-tight">
                          Gold Spot Price History &amp; Live Trend Chart
                        </h2>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/50">
                          <span aria-hidden="true" className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 animate-pulse"></span>
                          LIVE SPOT BENCHMARK
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-300 font-medium mt-1">
                        Interactive gold spot price history ({trendTimeframe}) and real-time performance for 24K, 22K, 21K, 18K &amp; Silver in {trendCountryRates.name} ({trendCountryRates.currencyCode}).
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase tracking-wider">
                        Market: <strong className="text-slate-900 dark:text-zinc-100">{trendCountryRates.name}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Clean 4-Column Professional Filter Controls */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 p-2 sm:p-2.5 bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl sm:rounded-2xl border border-slate-200/70 dark:border-zinc-800 mb-1">
                    {/* Timeframe Dropdown */}
                    <div className="flex items-center justify-between gap-1.5 bg-white dark:bg-zinc-800 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-zinc-700/80 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                      <label htmlFor="chart-timeframe-select" className="text-slate-600 dark:text-zinc-300 text-[10px] uppercase font-bold shrink-0 cursor-pointer">Timeframe:</label>
                      <select
                        id="chart-timeframe-select"
                        aria-label="Chart Timeframe"
                        value={trendTimeframe}
                        onChange={(e) => setTrendTimeframe(e.target.value)}
                        className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                      >
                        <option value="7 DAYS">7 Days (1 Week)</option>
                        <option value="30 DAYS">30 Days (1 Month)</option>
                        <option value="6 MONTHS">6 Months</option>
                        <option value="1 YEAR">1 Year</option>
                      </select>
                    </div>

                    {/* Country Selector */}
                    <div className="flex items-center justify-between gap-1.5 bg-white dark:bg-zinc-800 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-zinc-700/80 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                      <label htmlFor="chart-country-select" className="text-slate-600 dark:text-zinc-300 text-[10px] uppercase font-bold shrink-0 cursor-pointer">Country:</label>
                      <select
                        id="chart-country-select"
                        aria-label="Chart Country"
                        value={trendCountryCode}
                        onChange={(e) => {
                          setTrendCountryCode(e.target.value);
                          setTrendHoverIndex(null);
                        }}
                        className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white truncate"
                      >
                        {supportedDropdownCountries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} ({c.currency})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Purity Selector */}
                    <div className="flex items-center justify-between gap-1.5 bg-white dark:bg-zinc-800 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-zinc-700/80 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                      <label htmlFor="chart-purity-select" className="text-slate-600 dark:text-zinc-300 text-[10px] uppercase font-bold shrink-0 cursor-pointer">Purity:</label>
                      <select
                        id="chart-purity-select"
                        aria-label="Chart Gold Purity"
                        value={trendKarat}
                        onChange={(e) => setTrendKarat(e.target.value as any)}
                        className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                      >
                        <option value="24k">24K Gold</option>
                        <option value="22k">22K Gold</option>
                        <option value="21k">21K Gold</option>
                        <option value="18k">18K Gold</option>
                        <option value="silver">Silver</option>
                      </select>
                    </div>

                    {/* Unit Selector */}
                    <div className="flex items-center justify-between gap-1.5 bg-white dark:bg-zinc-800 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-zinc-700/80 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                      <label htmlFor="chart-unit-select" className="text-slate-600 dark:text-zinc-300 text-[10px] uppercase font-bold shrink-0 cursor-pointer">Unit:</label>
                      <select
                        id="chart-unit-select"
                        aria-label="Chart Weight Unit"
                        value={trendUnit}
                        onChange={(e) => setTrendUnit(e.target.value as any)}
                        className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                      >
                        <option value="Gram">Per Gram</option>
                        <option value="Oz">Per Oz</option>
                        <option value="Tola">Per Tola</option>
                        <option value="KG">Per KG</option>
                      </select>
                    </div>
                  </div>

                  {/* Dedicated OHLC Status Strip - Placed ABOVE chart */}
                  <div className="px-3 sm:px-5 py-2 sm:py-2.5 bg-slate-900 dark:bg-zinc-950 text-white border-b border-slate-800 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-x-3 sm:gap-x-5 gap-y-1.5 font-mono select-none rounded-t-xl">
                    <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                      <Calendar className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      <span className="text-xs sm:text-sm">{activeTrendHoverPoint.fullDate}</span>
                    </div>
                    <div className="flex items-center gap-2.5 sm:gap-4 text-[11px] sm:text-xs font-medium">
                      <span className="text-slate-300">O: <strong className="text-white font-semibold">{displayTrendPrice(activeTrendHoverPoint.open)}</strong></span>
                      <span className="text-emerald-400">H: <strong className="text-white font-semibold">{displayTrendPrice(activeTrendHoverPoint.high)}</strong></span>
                      <span className="text-rose-400">L: <strong className="text-white font-semibold">{displayTrendPrice(activeTrendHoverPoint.low)}</strong></span>
                      <span className="text-amber-300 font-bold">C: <strong className="text-amber-300 font-bold">{displayTrendPrice(activeTrendHoverPoint.close)}</strong></span>
                    </div>
                  </div>

                  {/* Interactive Main SVG Area */}
                  <div 
                    className="w-full h-[240px] xs:h-[280px] sm:h-[320px] md:h-[350px] relative select-none cursor-crosshair touch-pan-x bg-white dark:bg-zinc-950 rounded-b-xl border border-t-0 border-slate-200/80 dark:border-zinc-800 overflow-hidden"
                    onMouseMove={handleTrendChartMouseMove}
                    onTouchStart={handleTrendChartMouseMove}
                    onTouchMove={handleTrendChartMouseMove}
                    onMouseLeave={() => setTrendHoverIndex(null)}
                  >
                    <svg 
                      viewBox={`0 0 ${trendSvgWidth} ${trendSvgHeight}`} 
                      className="w-full h-full block" 
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <linearGradient id="goldGradient-home" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d4af37" stopOpacity="0.30" />
                          <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal Grid Lines & Highly Legible Y-Axis Price Ticks */}
                      {trendYAxisTicks.map((val, idx) => {
                        const y = trendPaddingTop + trendChartHeight * (1 - (val - trendMinYIndex) / (trendMaxYIndex - trendMinYIndex));
                        const displayPriceForTick = val;

                        return (
                          <g key={idx}>
                            <line 
                              x1={trendPaddingLeft} 
                              y1={y} 
                              x2={trendSvgWidth - trendPaddingRight} 
                              y2={y} 
                              stroke="currentColor" 
                              className="text-slate-200/80 dark:text-zinc-800" 
                              strokeWidth="1" 
                            />
                            <text 
                              x={trendPaddingLeft - 8} 
                              y={y + 3.5} 
                              textAnchor="end" 
                              fontSize="11" 
                              fontWeight="600" 
                              className="fill-slate-500 dark:fill-zinc-400 font-mono select-none"
                            >
                              {displayTrendPrice(displayPriceForTick, 1)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Area Fill */}
                      <path d={trendAreaPathD} fill="url(#goldGradient-home)" />

                      {/* Line Curve */}
                      <path d={trendCurvePathD} fill="none" stroke="#d4af37" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

                      {/* Bottom X-Axis Baseline */}
                      <line 
                        x1={trendPaddingLeft} 
                        y1={trendPaddingTop + trendChartHeight} 
                        x2={trendSvgWidth - trendPaddingRight} 
                        y2={trendPaddingTop + trendChartHeight} 
                        stroke="currentColor" 
                        className="text-slate-300 dark:text-zinc-700" 
                        strokeWidth="1" 
                      />

                      {/* Horizontal X-Axis Milestone Date Labels */}
                      {trendSvgCoords.filter(pt => pt.showAxisLabel).map((pt, i) => (
                        <g key={i}>
                          <line 
                            x1={pt.x} 
                            y1={trendPaddingTop + trendChartHeight} 
                            x2={pt.x} 
                            y2={trendPaddingTop + trendChartHeight + 4} 
                            stroke="currentColor" 
                            className="text-slate-400 dark:text-zinc-600" 
                            strokeWidth="1.5" 
                          />
                          <text 
                            x={pt.x} 
                            y={trendPaddingTop + trendChartHeight + 20} 
                            textAnchor="middle" 
                            fontSize="12"
                            fontWeight="700"
                            className="fill-slate-600 dark:fill-zinc-300 font-sans select-none"
                          >
                            {pt.date}
                          </text>
                        </g>
                      ))}

                      {/* Hover Point Highlight Dot */}
                      {trendActiveCoord && (
                        <circle 
                          cx={trendActiveCoord.x} 
                          cy={trendActiveCoord.y} 
                          r="5.5" 
                          fill="#d4af37" 
                          stroke="#ffffff" 
                          strokeWidth="2.5" 
                          className="shadow-sm filter drop-shadow" 
                        />
                      )}
                    </svg>

                    {/* Crosshair Overlay */}
                    {trendActiveCoord && (
                      <>
                        <div 
                          className="absolute top-0 bottom-0 pointer-events-none border-r border-dashed border-amber-500/70 z-10"
                          style={{ left: `${(trendActiveCoord.x / trendSvgWidth) * 100}%` }}
                        />
                        <div 
                          className="absolute left-0 right-0 pointer-events-none border-b border-dashed border-amber-500/70 z-10"
                          style={{ top: `${(trendActiveCoord.y / trendSvgHeight) * 100}%` }}
                        />
                        
                        {/* Price Badge on Hover */}
                        <div 
                          className="absolute pointer-events-none transform -translate-y-1/2 left-2 bg-slate-900 text-amber-300 text-xs font-mono font-bold px-2 py-1 rounded-md shadow-md border border-amber-500/40 z-20"
                          style={{ top: `${(trendActiveCoord.y / trendSvgHeight) * 100}%` }}
                        >
                          {displayTrendPrice(activeTrendHoverPoint.close)}
                        </div>
                      </>
                    )}

                  </div>

                  {/* Direct Dynamic Navigation to Country Gold Price Page */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 font-medium">
                      Looking for comprehensive country-specific gold breakdown?
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToCountryScreen(trendCountryCode)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-xs font-bold transition-all border border-amber-200/80 dark:border-amber-800/60 shadow-2xs group cursor-pointer"
                    >
                      <span>View {trendCountryRates.name} Full Live Gold Page &amp; Historical Table</span>
                      <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>

                </div>
              </div>

              {/* 3. Gold Price Performance: % Annual Change Section (100% Matching User Screenshot & Dynamic) */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm p-4 sm:p-6 overflow-hidden space-y-3.5">
                <h2 className="text-center font-black text-base sm:text-xl text-slate-900 dark:text-white tracking-tight">
                  Gold Price Performance: % Annual Change
                </h2>

                <div className="overflow-x-auto -mx-1 sm:mx-0">
                  <table className="w-full text-xs sm:text-[13px] border-collapse min-w-[580px] sm:min-w-full">
                    <thead>
                      <tr className="border-b border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white font-black text-xs sm:text-[13px]">
                        <th className="py-2 px-2.5 sm:px-3 text-left font-black">Year</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">USD</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">AUD</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">CAD</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">CHF</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">CNY</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">EUR</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">GBP</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">INR</th>
                        <th className="py-2 px-2 sm:px-2.5 text-right font-black">JPY</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono text-xs sm:text-[13px]">
                      {annualPerformance.rows.map((row, idx) => {
                        const isEven = idx % 2 === 0;
                        const currencies = ["usd", "aud", "cad", "chf", "cny", "eur", "gbp", "inr", "jpy"] as const;
                        return (
                          <tr
                            key={row.year}
                            className={isEven ? "bg-white dark:bg-zinc-900" : "bg-[#f4f6f8] dark:bg-zinc-800/40"}
                          >
                            <td className="py-1.5 sm:py-2 px-2.5 sm:px-3 font-bold text-slate-900 dark:text-zinc-100 font-sans text-left whitespace-nowrap">
                              {row.year}
                            </td>
                            {currencies.map((cur) => {
                              const val = row[cur];
                              const isPositive = val > 0;
                              const isZero = val === 0;
                              return (
                                <td
                                  key={cur}
                                  className={`py-1.5 sm:py-2 px-2 sm:px-2.5 text-right font-bold whitespace-nowrap ${
                                    isZero
                                      ? "text-slate-600 dark:text-zinc-400"
                                      : isPositive
                                      ? "text-[#15803d] dark:text-emerald-400"
                                      : "text-[#b91c1c] dark:text-rose-400"
                                  }`}
                                >
                                  {isPositive ? `+${val.toFixed(1)}%` : `${val.toFixed(1)}%`}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}

                      {/* Average Summary Row */}
                      <tr className="border-t-2 border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900">
                        <td className="py-2 px-2.5 sm:px-3 font-black text-slate-900 dark:text-white font-sans text-left whitespace-nowrap">
                          Average
                        </td>
                        {(["usd", "aud", "cad", "chf", "cny", "eur", "gbp", "inr", "jpy"] as const).map((cur) => (
                          <td
                            key={cur}
                            className="py-2 px-2 sm:px-2.5 text-right font-black font-mono text-slate-900 dark:text-zinc-100 whitespace-nowrap"
                          >
                            {annualPerformance.average[cur].toFixed(1)}%
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Footer with Branding & Dynamic Date exactly matching screenshot */}
                <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  <span>goldmonitor.org</span>
                  <span>{performanceLiveDateStr}</span>
                </div>
              </div>

            </div>

            {/* Right Column: 4 Cols (Gold Spot Price, Calculator, Latest News, Sidebar FAQ) */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Widget 0: Gold Spot Price (Headline & Dynamic Live Benchmark Card) */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                
                {/* Headline: Gold Spot Price with Live Status Badge */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <div aria-hidden="true" className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 border border-amber-500/20 dark:border-amber-400/20 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                        <span>Gold Spot Price</span>
                      </h2>
                      <p className="text-[10px] sm:text-[11px] text-slate-600 dark:text-zinc-300 font-medium">
                        XAU/USD International Spot Market
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700/50 shrink-0">
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse"></span>
                    LIVE SPOT
                  </span>
                </div>

                {/* Primary Spotlight Rate: 1 Ounce in USD */}
                <div className="bg-gradient-to-br from-amber-500/5 via-amber-500/10 to-amber-600/5 dark:from-zinc-800/80 dark:to-zinc-800/40 rounded-xl p-3.5 sm:p-4 border border-amber-500/20 dark:border-zinc-700/80 space-y-2.5">
                  <div className="flex items-baseline justify-between flex-wrap gap-1">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wide">
                      Spot Gold (1 Troy Ounce)
                    </span>
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-zinc-300">
                      99.9% Pure (24K)
                    </span>
                  </div>

                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl sm:text-3xl font-black font-mono text-slate-950 dark:text-white tracking-tight tabular-nums">
                        ${spotGoldData.spotOunce.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-xs font-bold text-slate-600 dark:text-zinc-300">
                        USD / oz
                      </span>
                    </div>

                    <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
                      spotGoldData.isUp 
                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50" 
                        : "bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-700/50"
                    }`}>
                      <span aria-hidden="true">{spotGoldData.isUp ? "▲" : "▼"}</span>
                      <span>{spotGoldData.isUp ? "+" : "-"}${spotGoldData.changeVal.toFixed(2)}</span>
                      <span>({spotGoldData.changePct})</span>
                    </div>
                  </div>

                  {/* Day's Range: Low & High */}
                  <div className="pt-2 border-t border-amber-500/15 dark:border-zinc-700/60 flex items-center justify-between text-[11px] font-mono text-slate-700 dark:text-zinc-300">
                    <div>
                      <span className="text-slate-600 dark:text-zinc-400 text-[10px] uppercase block font-sans font-bold">Day Low</span>
                      <span className="font-semibold">${spotGoldData.dayLow.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-600 dark:text-zinc-400 text-[10px] uppercase block font-sans font-bold">Day High</span>
                      <span className="font-semibold">${spotGoldData.dayHigh.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {/* Dynamic Spot Rates by Purity & Unit */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase tracking-wider px-1">
                    <span>Purity / Unit</span>
                    <span>Live Spot (USD)</span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-zinc-800 rounded-xl border border-slate-200/80 dark:border-zinc-800 overflow-hidden bg-slate-50/40 dark:bg-zinc-800/20 text-xs font-mono">
                    <div className="flex items-center justify-between p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <span className="font-sans font-bold text-slate-800 dark:text-zinc-200">24K Spot (Per Gram)</span>
                      <span className="font-bold text-slate-950 dark:text-white tabular-nums">${spotGoldData.baseGram.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <span className="font-sans font-medium text-slate-700 dark:text-zinc-300">22K Jewelry (Per Gram)</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">${usaRatesShortcut.p22k.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <span className="font-sans font-medium text-slate-700 dark:text-zinc-300">18K Fine (Per Gram)</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">${usaRatesShortcut.p18k.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <span className="font-sans font-medium text-slate-700 dark:text-zinc-300">1 Tola (11.66g Pure)</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">${spotGoldData.spotTola.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <span className="font-sans font-medium text-slate-700 dark:text-zinc-300">Silver Spot (Per Oz)</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">${spotGoldData.spotSilverOunce.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Direct Action Link */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigateToScreen("usa", "/us-gold-price")}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 border border-amber-200/80 dark:border-amber-800/60 rounded-xl transition-all cursor-pointer group"
                  >
                    <span>View Full US Gold &amp; Bullion Rates</span>
                    <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

              </div>

              {/* 2. Quick Gold Value Calculator Card */}
              <div className="bg-white dark:bg-zinc-900 rounded-3xl p-5 sm:p-6 border border-slate-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div aria-hidden="true" className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400">
                      <Calculator className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-extrabold text-[#0b1c30] dark:text-white">Gold Value Calculator</h3>
                  </div>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-zinc-300 uppercase tracking-wider">Instant</span>
                </div>

                {/* Calculator Inputs */}
                <div className="space-y-3">
                  <div>
                    <label htmlFor="calc-weight-input" className="text-[11px] font-bold text-slate-600 dark:text-zinc-300 block mb-1">
                      Weight / Quantity
                    </label>
                    <div className="flex gap-2">
                      <input 
                        id="calc-weight-input"
                        type="number"
                        min="0.01"
                        step="any"
                        aria-label="Weight or Quantity"
                        value={calcWeightVal}
                        onChange={(e) => setCalcWeightVal(Math.max(0.01, parseFloat(e.target.value) || 0))}
                        className="w-1/2 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm font-bold text-[#0b1c30] dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <label htmlFor="calc-unit-select" className="sr-only">
                        Weight Unit
                      </label>
                      <select 
                        id="calc-unit-select"
                        aria-label="Weight Unit"
                        value={calcUnitVal}
                        onChange={(e) => setCalcUnitVal(e.target.value)}
                        className="w-1/2 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-bold text-[#0b1c30] dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                      >
                        <option value="Gram">Grams</option>
                        <option value="Tola">Tola (11.66g)</option>
                        <option value="Ounce">Troy Ounce</option>
                        <option value="Kilogram">Kilogram</option>
                      </select>
                    </div>
                  </div>

                  {/* Purity and Country side-by-side */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="calc-purity-select" className="text-[11px] font-bold text-slate-600 dark:text-zinc-300 block mb-1">
                        Purity
                      </label>
                      <select 
                        id="calc-purity-select"
                        aria-label="Gold Purity"
                        value={calcPurityVal}
                        onChange={(e) => setCalcPurityVal(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-bold text-[#0b1c30] dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer truncate"
                      >
                        <option value="24k">24K (99.9% Pure)</option>
                        <option value="22k">22K (91.6% Jewelry)</option>
                        <option value="21k">21K (87.5% Gulf)</option>
                        <option value="18k">18K (75.0% Fine)</option>
                        <option value="14k">14K (58.5% Comm.)</option>
                        <option value="silver">Silver (.999)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="calc-country-select" className="text-[11px] font-bold text-slate-600 dark:text-zinc-300 block mb-1">
                        Country / Market
                      </label>
                      <select 
                        id="calc-country-select"
                        aria-label="Country or Market"
                        value={calcCountryCode}
                        onChange={(e) => setCalcCountryCode(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-bold text-[#0b1c30] dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer truncate"
                      >
                        {supportedDropdownCountries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} ({c.currency})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Result Box */}
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-center space-y-1">
                  <div className="text-[10px] uppercase font-bold text-amber-900 dark:text-amber-300 tracking-wider">
                    Estimated Total Value ({sidebarCalcResult.countryName} • {sidebarCalcResult.currency})
                  </div>
                  <div className="text-2xl font-black font-mono text-[#0b1c30] dark:text-white">
                    {sidebarCalcResult.formatted}
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={() => onNavigateToScreen("calculator")}
                  className="w-full py-2.5 bg-gradient-to-r from-[#C8A23B] to-[#E5D198] text-[#251a00] font-bold text-xs rounded-xl shadow-xs hover:opacity-95 transition-all text-center cursor-pointer"
                >
                  Open Advanced Multi-Currency Calculator →
                </button>
              </div>

              {/* 3. Latest Market News Card */}
              <div className="bg-white dark:bg-zinc-900 rounded-3xl p-5 sm:p-6 border border-slate-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div aria-hidden="true" className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400">
                      <Newspaper className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-extrabold text-[#0b1c30] dark:text-white">Market News</h3>
                  </div>
                  <button 
                    type="button"
                    onClick={() => onNavigateToScreen("news")}
                    className="text-amber-800 dark:text-amber-300 hover:text-amber-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    All News <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3.5 divide-y divide-slate-100 dark:divide-zinc-800">
                  {globalNews.filter(art => art.status !== "draft").slice(0, 3).map((art, idx) => (
                    <a 
                      key={art.id || idx}
                      href={`/news/${art.slug || art.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const targetUrl = `/news/${art.slug || art.id}`;
                        if (onNavigateToScreen) {
                          onNavigateToScreen("news", targetUrl);
                        } else {
                          window.history.pushState({}, "", targetUrl);
                          window.dispatchEvent(new PopStateEvent("popstate"));
                        }
                      }}
                      className={`group block ${idx > 0 ? "pt-3" : ""}`}
                    >
                      <div className="flex gap-3">
                        <img 
                          src={art.imageUrl || "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=400"} 
                          alt=""
                          aria-hidden="true"
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-zinc-800 group-hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-[#0b1c30] dark:text-white group-hover:text-amber-700 transition-colors line-clamp-2 leading-snug">
                            {art.title}
                          </h4>
                          <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-zinc-400 font-medium">
                            <span>{art.date}</span>
                            <span aria-hidden="true">•</span>
                            <span>{art.readTime}</span>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </section>

        {/* Why Trusted by Millions */}
        <section className="w-full py-8">
          <div className="bg-slate-100/70 dark:bg-zinc-900/50 rounded-3xl p-8 md:p-12 border border-slate-200/80 dark:border-zinc-800 text-center space-y-10">
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold text-[#0b1c30] dark:text-white">Why Trusted by Millions</h2>
              <p className="text-xs text-slate-700 dark:text-zinc-300 font-medium max-w-xl mx-auto mt-1">
                Our infrastructure is built on the pillars of speed, accuracy, and institutional-grade data integrity.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3">
                <div aria-hidden="true" className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-700 flex items-center justify-center mx-auto text-[#765b00]">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-[#0b1c30] dark:text-white">Real-Time Sync</h3>
                <p className="text-xs text-slate-700 dark:text-zinc-300 font-medium leading-relaxed max-w-xs mx-auto">
                  Latency-minimized data feeds from 15 global commodity exchanges updated every 60 seconds.
                </p>
              </div>

              <div className="space-y-3">
                <div aria-hidden="true" className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-700 flex items-center justify-center mx-auto text-[#765b00]">
                  <Shield className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-[#0b1c30] dark:text-white">Institutional Grade</h3>
                <p className="text-xs text-slate-700 dark:text-zinc-300 font-medium leading-relaxed max-w-xs mx-auto">
                  All price points are verified against multiple tier-1 liquidity providers and bank price-lists.
                </p>
              </div>

              <div className="space-y-3">
                <div aria-hidden="true" className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-700 flex items-center justify-center mx-auto text-[#765b00]">
                  <Globe className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-[#0b1c30] dark:text-white">Universal Reach</h3>
                <p className="text-xs text-slate-700 dark:text-zinc-300 font-medium leading-relaxed max-w-xs mx-auto">
                  Comprehensive coverage for 150+ countries including local jewelry retail rates and taxes.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Global Gold Price Today Overview & Market Guide */}
        <section className="w-full py-8">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-8">
            
            {/* Header & Main Introduction */}
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[#765b00] dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
                <Coins className="w-3.5 h-3.5" />
                <span>Market Intelligence Guide</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0b1c30] dark:text-white leading-tight">
                Global Gold Price Today – Live Gold Rates, Spot Gold Price & Market Updates
              </h2>
              <div className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed space-y-3 pt-1">
                <p>
                  Gold is one of the world's valuable and trusted assets making it an essential part of investing, wealth preservation, jewelry and international trade. Whether you are checking the gold price today comparing trends or planning your next investment having access to accurate and up-to-date information is more important than ever.
                </p>
                <p>
                  Our platform provides coverage of the current gold price across multiple countries and currencies. Visitors can easily track the gold price USA, gold price in Canada and many other international markets along with updates based on the global trading activity. We keep a close eye on the market movements so that we can keep our users abreast of the latest developments in the precious metals market.
                </p>
              </div>
            </div>

            {/* Structured Topics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              
              {/* 1. Live Gold Price Today */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Live Gold Price Today
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Gold prices today are based on worldwide economic factors such as demand across the globe, inflation levels, monetary policies from banks around the world, currency exchange rates and geopolitical incidents. Because of these factors gold prices can change throughout the trading day.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Our goal is to provide easy-to-understand information allowing investors, traders, jewelers, businesses and everyday consumers to monitor the market with confidence.
                </p>
              </div>

              {/* 2. Spot Gold. Global Market */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Spot Gold. Global Market
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  The price of spot gold is the actual price of gold in the current market which reflects its market value instantly. This price acts as the standard against which all other prices are compared.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Prices of gold in most cases are determined using the spot price of gold, alongside exchange rates and other factors. This makes the spot price one of the important indicators for anyone following the global gold market.
                </p>
              </div>

              {/* 3. Gold Price Per Ounce */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Gold Price Per Ounce
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  The gold price per ounce is the widely recognized international standard used in precious metals trading. Global exchanges, investment firms and financial news organizations typically quote gold prices in troy ounces.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  If you are looking for the gold price per ounce today or the current gold price per ounce our website provides updated information to help you monitor price movements and compare market trends over time.
                </p>
              </div>

              {/* 4. Gold Price Per Gram */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Gold Price Per Gram
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Many countries quote gold prices by weight making the gold price per gram an essential reference for jewelry buyers and investors.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  You can also find the gold price today per gram for purity levels allowing you to compare prices before buying or selling gold. Whether you are purchasing investment bars or jewelry price-per-gram information provides a convenient way to estimate value accurately.
                </p>
              </div>

              {/* 5. 14K Gold Price Per Gram */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  14K Gold Price Per Gram
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Jewelry is often manufactured using gold purities. One of the commonly searched values is the 14K gold price per gram especially in countries such as the United States and Canada.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Because 14K gold contains 58.5% pure gold its market value differs from 18K, 22K or 24K gold. Understanding purity levels helps buyers and sellers make decisions when evaluating jewelry and precious metals.
                </p>
              </div>

              {/* 6. Gold Price History & Historical Charts */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Gold Price History &amp; Historical Charts
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Gold price history and interactive trend charts allow investors and buyers to analyze precious metal performance over 7-day, 30-day, 6-month, and multi-year historical timeframes.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Historical gold price records help identify market resistance levels, long-term inflation hedges, and optimal jewelry purchasing periods across global benchmark currencies.
                </p>
              </div>

              {/* 7. Gold Price News */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Gold Price News
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Staying updated about gold price news is crucial for comprehending the reasons behind such changes in the market. News on the economy, inflation figures, interest rate policy, central bank buying or selling decision, political occurrences, and foreign exchange rates could influence the gold price.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  By getting updates from the market, one can comprehend the determinants that cause changes in gold prices.
                </p>
              </div>

              {/* 8. Why Millions of Investors Follow Gold Prices */}
              <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0b1c30] dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8a23b] shrink-0"></span>
                  Why Millions of Investors Follow Gold Prices
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Gold has always been perceived as an asset that provides safety during times of uncertainty. Investors all over the world track the price of gold in order to diversify their portfolios protect sleeves from inflation risks and minimize the risk of losing money.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
                  Whichever your reason for searching whether its tracking the gold price USA comparison of the gold price in Canada tracking the gold price or just seeking information on the current gold price today our website will offer you everything you need – accurate, trustworthy and user-friendly information.
                </p>
              </div>

            </div>

            {/* Closing footer note */}
            <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 text-xs sm:text-sm text-slate-500 dark:text-zinc-400 italic font-medium">
              In this constantly developing world of finance, it is important to be aware of the gold price trends and any other related issues. That is why we are doing our best to ensure reliable gold price information for our visitors.
            </div>

          </div>
        </section>

        {/* FAQ Section */}
        <section className="w-full max-w-4xl mx-auto space-y-6">
          <h2 className="text-xl font-extrabold text-center text-[#0b1c30] dark:text-white">Market Insights & Support</h2>
          
          <div className="space-y-3">
            {[
              { 
                q: "What is the gold price today?", 
                a: "The gold price today changes throughout the day based on international market conditions, the spot gold price, currency exchange rates, and global economic events. Our website provides regularly updated gold prices for countries around the world." 
              },
              { 
                q: "What is the current gold price per ounce?", 
                a: "Gold price in the present day varies from time to time during the day depending on several factors including the international market situation, gold spot price, exchange rates, and worldwide economic events. You can find gold prices on our website, which are updated daily for different countries of the world." 
              },
              { 
                q: "What is the spot gold price?", 
                a: "Current gold price per ounce is determined as the international market price of one ounce of gold." 
              },
              { 
                q: "How is the gold price per gram calculated?", 
                a: "The calculation of the gold price per gram is done through the conversion of the international gold price per ounce to grams and then taking into account currency conversion rates, taxes, import fees, and regional conditions in the market." 
              },
              { 
                q: "Why does the gold price change every day?", 
                a: "The current gold price varies depending on some factors like supply and demand for gold internationally, inflation, interest rate levels, economic policies, geopolitical issues, currency values, and investor sentiments." 
              },
              { 
                q: "Where can I check the latest gold price in the USA and Canada?", 
                a: "You may easily see the current Gold Price USA, Gold Price in Canada, and gold prices of many more nations right on our website. We give regular gold prices to help you keep yourself updated." 
              },
              { 
                q: "What is 14K gold price per gram?", 
                a: "The 14K gold price per gram represents the value of gold with approximately 58.5% purity. Since 14K gold contains less pure gold than 18K, 22K, or 24K gold, its price is generally lower." 
              },
              { 
                q: "How often are the gold prices updated?", 
                a: "Spot prices update every 60 seconds during live global market hours. Retail prices update every 15-30 minutes." 
              },
              { 
                q: "What is the difference between 24K and 22K gold?", 
                a: "24K gold is 99.9% pure, whereas 22K gold contains 91.6% pure gold mixed with alloys like silver or copper for added durability." 
              },
              { 
                q: "Are the prices inclusive of local VAT or Taxes?", 
                a: "Prices shown are base spot/retail prices. Individual country pages outline local duty and VAT rates where applicable." 
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
                <button 
                  type="button"
                  aria-expanded={openFaqIndex === idx}
                  onClick={() => toggleFaq(idx)}
                  className="w-full flex justify-between items-center p-5 text-left font-extrabold text-xs text-[#0b1c30] dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/50 cursor-pointer"
                >
                  <span>{item.q}</span>
                  {openFaqIndex === idx ? <ChevronUp aria-hidden="true" className="w-4 h-4 text-[#c8a23b]" /> : <ChevronDown aria-hidden="true" className="w-4 h-4 text-slate-500" />}
                </button>
                {openFaqIndex === idx && (
                  <div className="px-5 pb-5 text-xs text-slate-700 dark:text-zinc-300 font-medium leading-relaxed border-t border-slate-100 dark:border-zinc-800 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Newsletter Section */}
        <section className="w-full">
          <div className="bg-[#0f172a] rounded-3xl p-8 md:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-2 max-w-lg">
              <h2 className="text-2xl font-extrabold text-white">Stay Ahead of the Market</h2>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                Get daily commodity alerts, price drop notifications, and expert market sentiment reports delivered to your inbox.
              </p>
            </div>

            <div className="w-full md:w-auto">
              <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="newsletter-email-input" className="sr-only">
                  Business email address
                </label>
                <input 
                  id="newsletter-email-input"
                  type="email"
                  aria-label="Business email address"
                  placeholder="Enter your business email"
                  required
                  className="px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#c8a23b] w-full sm:w-auto min-w-0 sm:min-w-[260px]"
                />
                <button 
                  type="submit"
                  className="bg-gradient-to-r from-[#C8A23B] to-[#E5D198] text-[#251a00] px-6 py-3 rounded-xl font-bold text-xs hover:opacity-95 cursor-pointer whitespace-nowrap"
                >
                  Subscribe
                </button>
              </form>
              <p className="text-[10px] text-slate-300 uppercase tracking-widest mt-2 text-center md:text-left font-bold">
                Zero spam. Unsubscribe anytime.
              </p>
            </div>
          </div>
        </section>

        {/* Global Country Directory */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-slate-200 dark:border-zinc-800 shadow-sm mx-4 sm:mx-8 lg:mx-12 max-w-[1440px] mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Globe aria-hidden="true" className="w-5 h-5 text-[#765b00] dark:text-[#a88523]" />
            <h2 className="font-extrabold text-base text-[#0b1c30] dark:text-white">
              Global Gold Price Directory
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-300 mb-6">
            Select a country below to view real-time gold rates, carat price charts, and localized market analysis:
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
                type="button"
                onClick={() => onNavigateToScreen(country.screen)}
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-[#765b00] dark:hover:border-[#a88523] hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-all text-xs font-bold text-[#0b1c30] dark:text-zinc-200 cursor-pointer group text-left"
              >
                <CountryFlag code={country.code} countryName={country.name} decorative className="w-5 h-3.5 shrink-0 rounded-sm" />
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
