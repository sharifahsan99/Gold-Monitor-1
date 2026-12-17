import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Clock, Calendar, ArrowLeft, Globe, ChevronDown, CheckCircle2 } from "lucide-react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import CountryFlag from "./CountryFlag";
import Calculator from "./Calculator";
import FullNewsArticleModal from "./FullNewsArticleModal";
import { newsArticles as globalNewsArticles } from "../data";
import { 
  fetchNewsArticlesFromApi, 
  getLocalNewsArticles, 
  subscribeNewsUpdates, 
  NewsArticleItem 
} from "../lib/newsStore";
import { 
  getStoredBangladeshRates, 
  getStoredBangladeshHistory,
  asyncFetchAndSyncRatesFromGoldr,
  subscribeToGoldPriceUpdates,
  get24HourSlotsList,
  BangladeshGoldSyncData,
  HistoryRateItem,
  RateCategoryKey
} from "../lib/goldPriceSync";

interface BangladeshGoldPriceProps {
  onNavigateToScreen: (screenId: string, specificPath?: string) => void;
  isAdmin?: boolean;
}

export default function BangladeshGoldPrice({ onNavigateToScreen, isAdmin = false }: BangladeshGoldPriceProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Real-time synced gold rates state
  const [syncData, setSyncData] = useState<BangladeshGoldSyncData>(() => getStoredBangladeshRates());
  const [historyRates, setHistoryRates] = useState<HistoryRateItem[]>(() => getStoredBangladeshHistory());

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Bajus Gold Price in Bangladeshi - বাজুস আজকের সোনার দাম";
  }, []);

  // New Country, Commodity & Karat States for Gold Price Chart
  const [selectedCountryId, setSelectedCountryId] = useState<string>("bangladesh");
  const [selectedCommodity, setSelectedCommodity] = useState<"gold" | "silver">("gold");
  const [selectedKarat, setSelectedKarat] = useState<RateCategoryKey>("22k");

  useEffect(() => {
    // Subscribe to central gold price sync events
    const unsubscribe = subscribeToGoldPriceUpdates((updated) => {
      setSyncData(updated);
      setHistoryRates(getStoredBangladeshHistory());
    });
    return unsubscribe;
  }, []);

  // Hourly background timer to automatically sync prices in the background
  useEffect(() => {
    const timer = setInterval(() => {
      asyncFetchAndSyncRatesFromGoldr().then((updated) => {
        setSyncData(updated);
        setHistoryRates(getStoredBangladeshHistory());
      });
    }, 3600000); // Silent background auto-update every 1 hour

    return () => clearInterval(timer);
  }, []);

  const rates = syncData.rates;
  // Live News Articles State
  const [bdNews, setBdNews] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleItem | null>(null);
  const [showAllNews, setShowAllNews] = useState(false);

  useEffect(() => {
    fetchNewsArticlesFromApi().then((data) => {
      setBdNews(data);
    });
    const unsub = subscribeNewsUpdates((updated) => {
      setBdNews(updated);
    });
    return unsub;
  }, []);

  // Filter news strictly for Bangladesh
  const filteredBdNews = useMemo(() => {
    return bdNews.filter((art) => {
      const targetCodes = (art.targetCountries || (art.targetCountry ? [art.targetCountry] : [])).map((c) => (c || "").toUpperCase());
      const region = (art.region || "").toUpperCase();
      return (
        targetCodes.includes("BD") ||
        targetCodes.includes("BANGLADESH") ||
        region === "BD" ||
        region === "BANGLADESH"
      );
    });
  }, [bdNews]);

  const displayedBdNews = showAllNews ? filteredBdNews : filteredBdNews.slice(0, 4);

  const articlesList = filteredBdNews.map(art => ({
    id: art.id,
    title: art.title,
    summary: art.excerpt,
    category: art.category,
    date: art.date,
    imageUrl: art.imageUrl,
    content: art.content || art.excerpt
  }));

  // Real-time Bangladesh clock & date state
  const [bdTime, setBdTime] = useState<{ time: string; date: string }>({ time: "", date: "" });

  useEffect(() => {
    const updateTime = () => {
      try {
        const timeOptions: Intl.DateTimeFormatOptions = {
          timeZone: "Asia/Dhaka",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true
        };
        const dateOptions: Intl.DateTimeFormatOptions = {
          timeZone: "Asia/Dhaka",
          day: "numeric",
          month: "long",
          year: "numeric",
          weekday: "long"
        };

        const timeFormatter = new Intl.DateTimeFormat("bn-BD", timeOptions);
        const dateFormatter = new Intl.DateTimeFormat("bn-BD", dateOptions);

        const now = new Date();
        setBdTime({
          time: timeFormatter.format(now),
          date: dateFormatter.format(now)
        });
      } catch (err) {
        console.error("Failed to format Bangladesh time:", err);
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Unit state for home page price cards
  const [cardUnit, setCardUnit] = useState<"vhori" | "gram" | "ana" | "rati">("vhori");

  const getDisplayPrice = (vhoriPrice: number) => {
    if (cardUnit === "vhori") return vhoriPrice;
    if (cardUnit === "gram") return vhoriPrice / 11.664;
    if (cardUnit === "ana") return vhoriPrice / 16;
    if (cardUnit === "rati") return vhoriPrice / 96;
    return vhoriPrice;
  };

  const getUnitSubtitle = () => {
    if (cardUnit === "vhori") return "১ ভরি এর মূল্য";
    if (cardUnit === "gram") return "১ গ্রাম এর মূল্য";
    if (cardUnit === "ana") return "১ আনা এর মূল্য";
    if (cardUnit === "rati") return "১ রতি এর মূল্য";
    return "১ ভরি এর মূল্য";
  };

  // Chart Controls & Interactive Hover State (matching US, India, UAE design)
  const [chartKarat, setChartKarat] = useState<"22k" | "21k" | "18k" | "sanatan" | "silver">("22k");
  const [chartUnit, setChartUnit] = useState<"Vhori" | "Gram" | "Ana" | "Rati" | "10g" | "Tola" | "Oz">("Vhori");
  const [activeTimeframe, setActiveTimeframe] = useState<"7 DAYS" | "MONTH" | "30 DAYS" | "YTD" | "1 YEAR">("30 DAYS");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Unit multiplier relative to 1 Vhori (11.664 g)
  const getUnitMult = (unit: string) => {
    switch (unit) {
      case "Vhori": return 1.0;
      case "Gram": return 1 / 11.664;
      case "Ana": return 1 / 16;
      case "Rati": return 1 / 96;
      case "10g": return 10 / 11.664;
      case "Tola": return 11.6638 / 11.664;
      case "Oz": return 31.1035 / 11.664;
      default: return 1.0;
    }
  };

  const getUnitLabel = (unit: string) => {
    switch (unit) {
      case "Vhori": return "ভরি";
      case "Gram": return "গ্রাম";
      case "Ana": return "আনা";
      case "Rati": return "রতি";
      case "10g": return "১০ গ্রাম";
      case "Tola": return "তোলা";
      case "Oz": return "আউন্স";
      default: return "ভরি";
    }
  };

  const getKaratLabel = (karat: string) => {
    switch (karat) {
      case "22k": return "22K Gold (২২ ক্যারেট)";
      case "21k": return "21K Gold (২১ ক্যারেট)";
      case "18k": return "18K Gold (১৮ ক্যারেট)";
      case "sanatan": return "Traditional (সনাতন স্বর্ণ)";
      case "silver": return "Silver (রূপা)";
      default: return "22K Gold";
    }
  };

  // Base live vhori price in Bangladesh
  const baseVhoriPrice = useMemo(() => {
    if (chartKarat === "silver") {
      return rates.silver?.pricePerVhori || 3550;
    }
    return rates[chartKarat]?.pricePerVhori || (chartKarat === "22k" ? 223074 : chartKarat === "21k" ? 213043 : chartKarat === "18k" ? 182950 : 149300);
  }, [rates, chartKarat]);

  const activeChartCurrentPrice = useMemo(() => {
    return baseVhoriPrice * getUnitMult(chartUnit);
  }, [baseVhoriPrice, chartUnit]);

  // Exact 1-Year historical dataset benchmark (61 points)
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
    if (activeTimeframe === "7 DAYS" || activeTimeframe === "7D") {
      slice = image1YearRaw.slice(-7);
    } else if (activeTimeframe === "30 DAYS" || activeTimeframe === "30D") {
      slice = image1YearRaw.slice(-16);
    } else if (activeTimeframe === "6 MONTHS" || activeTimeframe === "6M" || activeTimeframe === "6 MONTH") {
      slice = image1YearRaw.slice(-31);
    } else {
      slice = image1YearRaw; // 1 YEAR
    }

    const lastVal = slice[slice.length - 1].index;
    const scaleFactor = activeChartCurrentPrice / lastVal;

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

  // SVG dimensions & coordinate calculations matching GoldPriceZ layout
  const svgWidth = 850;
  const svgHeight = 350;
  const paddingLeft = 42;
  const paddingRight = 12;
  const paddingTop = 15;
  const paddingBottom = 70;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // Y-axis ticks from 180 down to 100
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

  const convertToBanglaDigits = (numStr: string) => {
    const englishToBanglaDigits: Record<string, string> = {
      "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪",
      "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯"
    };
    return numStr.split("").map(char => englishToBanglaDigits[char] || char).join("");
  };

  // FAQ Accordions State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  // Show 7 items (last 7 days) by default, or 30 items (last 30 days) when expanded
  const displayedHistory = useMemo(() => {
    if (isHistoryExpanded) {
      return historyRates.slice(0, 30);
    }
    return historyRates.slice(0, 7);
  }, [historyRates, isHistoryExpanded]);

  // Helper for price changes
  const renderPriceChange = (rate: any) => {
    if (!rate) return null;
    const isUp = rate.isUp;
    const isStable = rate.change === "স্থির" || rate.changePercentage === "০.০০%";
    
    if (isStable) {
      return (
        <div className="flex items-center gap-1 text-zinc-400 dark:text-zinc-500 font-bold text-[11px] sm:text-xs">
          <span>—</span>
          <span>স্থির (০.০০%)</span>
        </div>
      );
    }
    
    return (
      <div className={`flex items-center gap-0.5 font-bold text-[11px] sm:text-xs ${isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
        <span className="text-xs sm:text-sm font-black">{isUp ? "↑" : "↓"}</span>
        <span>{rate.change} ({rate.changePercentage})</span>
      </div>
    );
  };

  const formatBanglaDate = (dateStr: string) => {
    if (!dateStr) return "";
    const monthsBangla = [
      "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
      "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"
    ];
    
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const dayEng = parseInt(parts[2], 10);
        const monthIndex = parseInt(parts[1], 10) - 1;
        const yearEng = parts[0];
        
        if (!isNaN(dayEng) && monthIndex >= 0 && monthIndex < 12) {
          const dayB = convertToBanglaDigits(String(dayEng));
          const monthB = monthsBangla[monthIndex];
          const yearB = convertToBanglaDigits(yearEng);
          return `${dayB} ${monthB}, ${yearB}`;
        }
      }
    } catch (e) {}
    return dateStr;
  };

  const formatBanglaCurrency = (num: number) => {
    if (isNaN(num)) return "৳ ০";
    const rounded = Math.round(num);
    const formattedNum = rounded.toLocaleString("en-US");
    return "৳ " + convertToBanglaDigits(formattedNum);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950/30 text-zinc-800 dark:text-zinc-100">
      {/* Top Navbar */}
      <HeaderNavbar activeScreen="prices" onNavigateToScreen={onNavigateToScreen} />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-6 bg-gradient-to-b from-amber-500/10 to-transparent dark:from-zinc-900/20">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Real-time clock badge */}
          {bdTime.time && (
            <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2 mb-4 rounded-full bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/25 dark:border-amber-500/20 backdrop-blur-md shadow-md">
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                লাইভ আপডেট
              </span>
              <span className="h-4 w-[1px] bg-amber-500/25"></span>
              <span className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                বাংলাদেশ সময়: <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">{bdTime.time}</span>
              </span>
              <span className="h-4 w-[1px] bg-amber-500/25 hidden sm:inline-block"></span>
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <Calendar className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                {bdTime.date}
              </span>
            </div>
          )}

          <h1 className="font-display text-lg sm:text-3xl md:text-5xl font-black text-zinc-900 dark:text-white tracking-tight mb-2.5 leading-tight flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <CountryFlag code="BD" countryName="Bangladesh" className="w-7 sm:w-9 h-5 sm:h-6.5 shadow-sm inline-block" />
            <span>আজকের স্বর্ণের দাম - <span className="bg-gradient-to-r from-amber-600 to-yellow-500 bg-clip-text text-transparent">Gold Price in Bangladesh</span></span>
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto font-medium">
            আজকের BAJUS স্বর্ণের দাম, আন্তর্জাতিক স্বর্ণের বাজার, রূপার দাম এবং প্রিমিয়াম স্বর্ণের মূল্য ক্যালকুলেটর।
          </p>
        </div>
      </section>

      {/* Live Gold Price Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 mb-8">

        {/* Unit Selector Buttons */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mb-4 bg-white dark:bg-zinc-900 p-3.5 rounded-2xl border border-zinc-100 dark:border-zinc-800/80 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200">আজকের স্বর্ণ ও রূপার বাজার দর</span>
          </div>
          <div className="bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl flex gap-1 w-full sm:w-auto overflow-x-auto">
            {(["vhori", "gram", "ana", "rati"] as const).map((unit) => (
              <button
                key={unit}
                onClick={() => setCardUnit(unit)}
                className={`flex-1 sm:flex-initial py-1.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  cardUnit === unit
                    ? "bg-amber-500 text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {unit === "vhori" ? "ভরি (Vori)" : unit === "gram" ? "গ্রাম (Gram)" : unit === "ana" ? "আনা (Ana)" : "রতি (Rati)"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6">
          {/* Card map over rates keys (excluding 24K for Bangladesh) plus USD */}
          {(["22k", "21k", "18k", "sanatan", "silver", "usd"] as const).map((key) => {
            const isSilver = key === "silver";
            const isUsd = key === "usd";
            const label = key === "22k" ? "২২ ক্যারেট" : key === "21k" ? "২১ ক্যারেট" : key === "18k" ? "১৮ ক্যারেট" : key === "sanatan" ? "সনাতন স্বর্ণ" : key === "silver" ? "রূপা (২২ ক্যারেট)" : "ইউএসডি রেট";
            const emoji = isUsd ? "💵" : isSilver ? "🥈" : key === "22k" ? "👑" : key === "21k" ? "🥇" : key === "18k" ? "💎" : "🔱";
            const rate = isUsd 
              ? { pricePerVhori: 0, updateTime: "", change: "৳ ০.২০", changePercentage: "০.১৫%", isUp: true }
              : (rates[key] || { pricePerVhori: 0, updateTime: "", change: "", changePercentage: "", isUp: true });
            
            const displayPriceText = isUsd
              ? "৳ ১১৮.৫০"
              : formatBanglaCurrency(getDisplayPrice(rate.pricePerVhori));

            return (
              <div
                key={key}
                className="bg-white dark:bg-zinc-900 p-3 sm:p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex justify-between items-center mb-2 sm:mb-3">
                    <span className="bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-400 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-extrabold border border-amber-500/10">
                      {label}
                    </span>
                    <span className="text-xl sm:text-2xl leading-none select-none inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-500/10 font-['Segoe_UI_Emoji','Apple_Color_Emoji','Noto_Color_Emoji',sans-serif]">
                      {emoji}
                    </span>
                  </div>
                  <h3 className="text-zinc-900 dark:text-white font-display text-lg sm:text-2xl font-black tracking-tight mb-1 sm:mb-1.5">
                    {displayPriceText}
                  </h3>
                  {renderPriceChange(rate)}
                </div>
              </div>
            );
          })}
        </div>

        {/* BAJUS Official Rate Table */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-amber-500/30 dark:border-zinc-800 overflow-hidden shadow-sm">
          <div className="p-3.5 sm:p-4 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base sm:text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                প্রতি ভরি স্বর্ণের দাম (বাংলাদেশ জুয়েলার্স সমিতি - বাজুস)
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
                সরাসরি বাজুস (BAJUS) নির্ধারিত বর্তমান বাজার দর
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/20 self-start sm:self-auto">
              আজকের ভেরিফাইড বাজার দর
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-100 dark:border-zinc-800 text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 font-bold">
                  <th className="px-2 sm:px-4 py-2.5 sm:py-3.5 pl-3 sm:pl-6">
                    <span className="hidden sm:inline">স্বর্ণের ক্যাটাগরি (Gold Type)</span>
                    <span className="sm:hidden">ক্যাটাগরি</span>
                  </th>
                  <th className="px-2 sm:px-4 py-2.5 sm:py-3.5 text-amber-700 dark:text-amber-400">
                    <span className="hidden sm:inline">সোনার বাজার মূল্য (প্রতি ভরি)</span>
                    <span className="sm:hidden">বর্তমান মূল্য (ভরি)</span>
                  </th>
                  <th className="px-2 sm:px-4 py-2.5 sm:py-3.5 text-zinc-600 dark:text-zinc-300">
                    <span className="hidden sm:inline">পুরাতন বিক্রয় মূল্য (প্রতি ভরি)</span>
                    <span className="sm:hidden">পুরাতন মূল্য (ভরি)</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 text-xs sm:text-sm">
                <tr className="hover:bg-amber-500/5 transition-colors">
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3 pl-3 sm:pl-6 font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                    <span className="hidden sm:inline">22 Karat Gold</span>
                    <span className="sm:hidden">22 Karat</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-black text-amber-600 dark:text-amber-400 text-xs sm:text-base whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(rates["22k"]?.pricePerVhori || 223074))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,789.15</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(220858))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,770.00</span>
                  </td>
                </tr>

                <tr className="hover:bg-amber-500/5 transition-colors">
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3 pl-3 sm:pl-6 font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                    <span className="hidden sm:inline">21 Karat Gold</span>
                    <span className="sm:hidden">21 Karat</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-black text-amber-600 dark:text-amber-400 text-xs sm:text-base whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(rates["21k"]?.pricePerVhori || 213043))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,708.84</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(210943))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,690.00</span>
                  </td>
                </tr>

                <tr className="hover:bg-amber-500/5 transition-colors">
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3 pl-3 sm:pl-6 font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                    <span className="hidden sm:inline">18 Karat Gold</span>
                    <span className="sm:hidden">18 Karat</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-black text-amber-600 dark:text-amber-400 text-xs sm:text-base whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(rates["18k"]?.pricePerVhori || 182950))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,467.89</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(181200))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,450.00</span>
                  </td>
                </tr>

                <tr className="hover:bg-amber-500/5 transition-colors">
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3 pl-3 sm:pl-6 font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                    <span className="hidden sm:inline">Traditional (সনাতন)</span>
                    <span className="sm:hidden">সনাতন</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-black text-amber-600 dark:text-amber-400 text-xs sm:text-base whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(rates["sanatan"]?.pricePerVhori || 149300))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,199.07</span>
                  </td>
                  <td className="px-2 sm:px-4 py-2.5 sm:py-3">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm whitespace-nowrap block">
                      {formatBanglaCurrency(getDisplayPrice(148016))}
                    </span>
                    <span className="text-[10px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono block">$1,185.00</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Interactive Professional Chart Section */}
      <section className="bg-zinc-50 dark:bg-zinc-900/40 py-6 sm:py-8 border-y border-zinc-100 dark:border-zinc-800/40 mb-8">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-4">
            {/* Main Chart Column */}
            <div className="lg:col-span-2 bg-white dark:bg-zinc-900 p-3 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 sm:gap-3 mb-3 sm:mb-5">
                <div className="flex items-center gap-2 sm:gap-3">
                  <h2 className="font-display font-bold text-sm sm:text-base md:text-lg text-[#0b1c30] dark:text-white leading-snug">
                    Live Gold &amp; Silver Price Chart in Bangladesh (BDT)
                  </h2>
                  <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] sm:text-[11px] rounded-full font-bold uppercase border border-emerald-500/20 shrink-0">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                    LIVE
                  </div>
                </div>
              </div>

              <div className="flex-grow min-h-[360px] sm:min-h-[420px] relative rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col">
                
                {/* Chart Toolbar matching other Country Pages - Mobile Friendly */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between px-2.5 sm:px-4 py-2 border-b border-slate-200/80 dark:border-zinc-800 bg-[#f4f2f6] dark:bg-zinc-900 gap-2">
                  <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-0.5 px-0.5 sm:mx-0 sm:px-0 shrink-0">
                    {["7 DAYS", "30 DAYS", "6 MONTHS", "1 YEAR"].map((tf) => (
                      <button
                        key={tf}
                        onClick={() => { setActiveTimeframe(tf); setHoverIndex(null); }}
                        className={`px-2 sm:px-3 py-1.5 sm:py-1 text-[10px] sm:text-xs font-bold transition-all cursor-pointer border rounded-xs whitespace-nowrap active:scale-95 touch-manipulation ${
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
                    <div className="flex-1 sm:flex-initial flex items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded border border-slate-200/60 dark:border-zinc-700/60 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                      <span className="text-slate-400 text-[10px] shrink-0">Unit:</span>
                      <select
                        value={chartUnit}
                        onChange={(e) => {
                          setChartUnit(e.target.value as any);
                          setHoverIndex(null);
                        }}
                        className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                      >
                        <option value="Vhori">Per Vori</option>
                        <option value="Gram">Per Gram</option>
                        <option value="10g">Per 10 Grams</option>
                        <option value="Ana">Per Ana</option>
                        <option value="Rati">Per Rati</option>
                        <option value="Tola">Per Tola</option>
                        <option value="Oz">Per Ounce</option>
                      </select>
                    </div>

                    <div className="flex-1 sm:flex-initial flex items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-white dark:bg-zinc-800 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded border border-slate-200/60 dark:border-zinc-700/60 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 shadow-2xs">
                      <span className="text-slate-400 text-[10px] shrink-0">Purity:</span>
                      <select
                        value={chartKarat}
                        onChange={(e) => {
                          setChartKarat(e.target.value as any);
                          setHoverIndex(null);
                        }}
                        className="w-full bg-transparent text-[11px] sm:text-xs font-bold focus:outline-none cursor-pointer dark:bg-zinc-800 dark:text-white"
                      >
                        <option value="22k">22K Gold</option>
                        <option value="21k">21K Gold</option>
                        <option value="18k">18K Gold</option>
                        <option value="sanatan">Traditional Gold</option>
                        <option value="silver">Pure Silver</option>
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
                  onTouchEnd={() => setHoverIndex(null)}
                >
                  {/* SVG Chart Graphic */}
                  <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                    <defs>
                      <linearGradient id="bdGreenGrad" x1="0%" x2="0%" y1="0%" y2="100%">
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
                    <path d={areaPathD} fill="url(#bdGreenGrad)" />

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
                        ৳{Math.round(activeCoord.price).toLocaleString("en-IN")}
                      </div>

                      {/* Dynamic OHLC Tooltip Box */}
                      <div className="absolute top-2 left-10 right-2 sm:right-auto sm:left-14 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm border border-slate-200 dark:border-zinc-800 p-1.5 sm:p-2.5 rounded-xl shadow-md flex items-center justify-between sm:justify-start gap-2 sm:gap-4 z-20 overflow-x-auto no-scrollbar">
                        <div className="flex flex-col shrink-0">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Date</span>
                          <span className="text-[10px] sm:text-[11px] font-mono font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                            {activeHoverPoint.date} {activeHoverPoint.isToday ? "(Live)" : ""}
                          </span>
                        </div>
                        <div className="flex flex-col shrink-0">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Open</span>
                          <span className="text-[10px] sm:text-[11px] font-mono font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                            ৳{Math.round(activeHoverPoint.open).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex flex-col shrink-0">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">High</span>
                          <span className="text-[10px] sm:text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            ৳{Math.round(activeHoverPoint.high).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex flex-col shrink-0 hidden xs:flex">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Low</span>
                          <span className="text-[10px] sm:text-[11px] font-mono font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                            ৳{Math.round(activeHoverPoint.low).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex flex-col shrink-0">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">Close</span>
                          <span className="text-[10px] sm:text-[11px] font-mono font-bold text-green-700 dark:text-green-400 whitespace-nowrap">
                            ৳{Math.round(activeHoverPoint.close).toLocaleString("en-IN")}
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
                    ৳{Math.round(activeChartCurrentPrice).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                  <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">High ({activeTimeframe})</span>
                  <span className="text-xs sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono truncate block">
                    ৳{Math.round(maxChartPrice).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                  <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">Low ({activeTimeframe})</span>
                  <span className="text-xs sm:text-lg font-black text-rose-600 dark:text-rose-400 font-mono truncate block">
                    ৳{Math.round(minChartPrice).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
                  <span className="text-[9px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 block mb-0.5 sm:mb-1 truncate">Daily Change</span>
                  <div className="flex items-center gap-1 text-xs sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono truncate">
                    <span className="material-symbols-outlined text-sm sm:text-base">trending_up</span>
                    <span>+0.45%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Market Summary & BAJUS Info */}
            <div className="flex flex-col gap-6">
              <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-sm flex-1">
                <h3 className="font-display font-bold text-lg text-[#0b1c30] dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-500">analytics</span>
                  বাংলাদেশ বাজার তথ্য (Market Summary)
                </h3>
                <div className="space-y-3.5 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">আজকের ২২ ক্যারেট রেঞ্জ:</span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white">
                      ৳ {(rates["22k"]?.pricePerVhori * 0.995).toLocaleString("en-IN", { maximumFractionDigits: 0 })} - ৳ {(rates["22k"]?.pricePerVhori * 1.005).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">৫২ সপ্তাহের সর্বোচ্চ:</span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white">৳ {(rates["22k"]?.pricePerVhori * 1.08).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">কারেন্সি কোড:</span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white">BDT (৳)</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">নির্ধারক সংস্থা:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">বাজুস (BAJUS)</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-500 dark:text-zinc-400">ভ্যাট নীতি (NBR VAT):</span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">স্থির ২,৫০০ ৳/ভরি</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500 dark:text-zinc-400">২৪ ঘণ্টার প্রবণতা:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[16px]">trending_up</span> ঊর্ধ্বমুখী
                    </span>
                  </div>
                </div>

                <div className="mt-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    <span className="material-symbols-outlined text-sm text-amber-600">info</span>
                    বাজুস নির্দেশিকা
                  </div>
                  বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) কর্তৃক নির্ধারিত সর্বশেষ কার্যকর মূল্য তালিকা অনুযায়ী এই চার্ট ও দর হালনাগাদ করা হয়েছে।
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Historical Price Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 mb-8">
        <h2 className="font-display text-2xl font-black text-zinc-900 dark:text-white mb-4">
          পূর্ববর্তী মূল্যের তালিকা
        </h2>
        <div className="overflow-hidden rounded-2xl border border-zinc-100 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/40 border-b border-zinc-100 dark:border-zinc-800 text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-400 font-bold">
                  <th className="px-1.5 sm:px-4 py-2.5 sm:py-3.5 pl-2 sm:pl-4 font-bold text-zinc-900 dark:text-white">তারিখ</th>
                  <th className="px-1 sm:px-4 py-2.5 sm:py-3.5 font-bold text-zinc-900 dark:text-white text-center sm:text-left">
                    <span className="hidden sm:inline">২২ ক্যারেট</span>
                    <span className="sm:hidden">২২K</span>
                  </th>
                  <th className="px-1 sm:px-4 py-2.5 sm:py-3.5 font-bold text-zinc-900 dark:text-white text-center sm:text-left">
                    <span className="hidden sm:inline">২১ ক্যারেট</span>
                    <span className="sm:hidden">২১K</span>
                  </th>
                  <th className="px-1 sm:px-4 py-2.5 sm:py-3.5 font-bold text-zinc-900 dark:text-white text-center sm:text-left">
                    <span className="hidden sm:inline">১৮ ক্যারেট</span>
                    <span className="sm:hidden">১৮K</span>
                  </th>
                  <th className="px-1 sm:px-4 py-2.5 sm:py-3.5 font-bold text-zinc-900 dark:text-white text-center sm:text-left">সনাতন</th>
                  <th className="px-1 sm:px-4 py-2.5 sm:py-3.5 font-bold text-zinc-900 dark:text-white text-center sm:text-left pr-2 sm:pr-4">রূপা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {displayedHistory.map((h, idx) => {
                  return (
                    <tr key={idx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-colors">
                      <td className="px-1.5 sm:px-4 py-2 sm:py-3 pl-2 sm:pl-4 text-[10px] sm:text-sm font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
                        {formatBanglaDate(h.date)}
                      </td>
                      <td className="px-1 sm:px-4 py-2 sm:py-3 text-[10px] sm:text-sm font-extrabold text-amber-600 dark:text-amber-400 whitespace-nowrap text-center sm:text-left">
                        {formatBanglaCurrency(h.rates["22k"])}
                      </td>
                      <td className="px-1 sm:px-4 py-2 sm:py-3 text-[10px] sm:text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap text-center sm:text-left">
                        {formatBanglaCurrency(h.rates["21k"])}
                      </td>
                      <td className="px-1 sm:px-4 py-2 sm:py-3 text-[10px] sm:text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap text-center sm:text-left">
                        {formatBanglaCurrency(h.rates["18k"])}
                      </td>
                      <td className="px-1 sm:px-4 py-2 sm:py-3 text-[10px] sm:text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap text-center sm:text-left">
                        {formatBanglaCurrency(h.rates["sanatan"])}
                      </td>
                      <td className="px-1 sm:px-4 py-2 sm:py-3 text-[10px] sm:text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap text-center sm:text-left pr-2 sm:pr-4">
                        {formatBanglaCurrency(h.rates["silver"])}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mt-4 text-center">
          <button
            onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
            className="bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 hover:bg-amber-500 hover:text-white px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer border border-amber-500/10"
          >
            {isHistoryExpanded ? "ইতিহাস সংক্ষেপ করুন (৭ দিন)" : "সম্পূর্ণ ইতিহাস দেখুন (৩০ দিন)"}
          </button>
        </div>
      </section>

      {/* Gold Calculator Preview Section */}
      <section className="bg-slate-100/70 dark:bg-zinc-950/40 py-6 sm:py-8 border-y border-zinc-200/60 dark:border-zinc-800/60 mb-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-4">
            <h2 className="font-display text-xl sm:text-2xl font-black text-zinc-900 dark:text-white mb-1">
              স্বর্ণের সঠিক মূল্য হিসাব করুন (ক্যালকুলেটর)
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed font-medium">
              আপনার স্বর্ণের ক্যারেট ও ওজন (ভরি, আনা, রতি, পয়েন্ট বা গ্রাম) অনুযায়ী তাৎক্ষণিক বাজার মূল্য হিসাব করুন।
            </p>
          </div>
          <Calculator hideHeader={true} />
        </div>
      </section>

      {/* Bangladesh Gold News Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 mb-8">
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white flex items-center gap-2">
                <span>🇧🇩</span> Latest Bangladesh Gold News (বাংলাদেশ গোল্ড নিউজ)
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                বাংলাদেশের স্বর্ণের বাজার, বাজুস (BAJUS) নীতিমালা ও আন্তর্জাতিক মূল্য সম্পর্কিত খবর
              </p>
            </div>
            {filteredBdNews.length > 0 && (
              <button
                onClick={() => setShowAllNews(!showAllNews)}
                className="px-4 py-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-bold rounded-xl hover:bg-amber-500/20 transition-all cursor-pointer shrink-0"
              >
                {showAllNews ? "সংবাদ সংক্ষেপ করুন" : "সকল সংবাদ দেখুন →"}
              </button>
            )}
          </div>

          {filteredBdNews.length === 0 ? (
            <div className="bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-700/60 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-zinc-900 dark:text-white">এখনো কোনো সংবাদ প্রকাশিত হয়নি।</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">এডমিন প্যানেল থেকে বাংলাদেশ সম্পর্কিত সংবাদ প্রকাশ করা হলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayedBdNews.map((art) => (
                <a
                  key={art.id}
                  href={`/news/${art.slug || art.id}`}
                  onClick={(e) => {
                    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      const targetUrl = `/news/${art.slug || art.id}`;
                      if (onNavigateToScreen) {
                        onNavigateToScreen("news", targetUrl);
                      } else {
                        window.history.pushState({}, "", targetUrl);
                        window.dispatchEvent(new PopStateEvent("popstate"));
                      }
                    }
                  }}
                  className="bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 overflow-hidden hover:border-amber-500/40 transition-all flex flex-col group cursor-pointer hover:shadow-md block"
                >
                  <div className="h-44 overflow-hidden relative bg-slate-200 dark:bg-zinc-700">
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-amber-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow">
                      {art.category}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono font-bold">{art.author} • {art.date}</p>
                      <h3 className="font-display text-base font-black text-zinc-900 dark:text-white group-hover:text-amber-600 transition-colors line-clamp-2 leading-snug">
                        {art.title}
                      </h3>
                      <p className="text-zinc-500 dark:text-zinc-400 text-xs line-clamp-3 leading-relaxed">
                        {art.excerpt}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-zinc-200/50 dark:border-zinc-800 flex justify-between items-center text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                      <span>{art.readTime || "৩ মিনিট পঠন"}</span>
                      <span className="group-hover:underline">সম্পূর্ণ পড়ুন →</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Comprehensive BAJUS Gold Rate 2026 Guide & SEO Article */}
      <section className="py-12 bg-white dark:bg-zinc-950 border-t border-zinc-200/60 dark:border-zinc-800/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          {/* Main Title & Intro Header */}
          <div className="space-y-4 text-center sm:text-left border-b border-zinc-100 dark:border-zinc-800/80 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-black tracking-wide border border-amber-500/20">
              <span>গাইড ও বাজার বিশ্লেষণ</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white leading-tight">
              বাজুস আজকের সোনার দাম ২০২৬: বাংলাদেশে স্বর্ণের দাম ও সর্বশেষ তথ্য
            </h2>
            <div className="space-y-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed font-normal">
              <p>
                স্বর্ণের দাম, সোনার দাম, Gold Price in Bangladesh, Gold Rate Today, Today Gold Price in Bangladesh—এই কথা গুলো প্রতিদিনই হাজার হাজার মানুষ সার্চ করেন। কেউ গহনা কেনার জন্য, কেউ বিনিয়োগ (Investment) করার জন্য, আবার কেউ শুধুমাত্র আজকের স্বর্ণের দাম কত জানার জন্য।
              </p>
              <p>
                আপনি যদি জানতে চান Gold Price in Bangladesh Today, ২২ ক্যারেট স্বর্ণের দাম কত Today 2026 বাংলাদেশ, ২২ ক্যারেট সোনার দাম ভরি, ১ ভরি সোনার দাম কত, ১ আনা সোনার দাম কত, তাহলে এই তথ্যগুলো আপনার জন্য খুবই গুরুত্বপূর্ণ।
              </p>
              <p className="bg-amber-50/60 dark:bg-amber-950/20 border-l-4 border-amber-500 p-4 rounded-r-xl text-zinc-700 dark:text-zinc-200 text-sm font-medium">
                আমাদের ওয়েবসাইটে প্রকাশিত Gold Price in Bangladesh নিয়মিত নির্ভরযোগ্য তথ্যের ভিত্তিতে আপডেট করা হয়, যাতে আপনি সহজেই আজকের সোনার দাম, স্বর্ণের দাম ভরি/আনা /রতি, বিভিন্ন ক্যারেটের সোনার মূল্য এবং বাজার সম্পর্কে ধারণা নিতে পারেন খুব সহজে।
              </p>
            </div>
          </div>

          {/* Detailed Content Grid / Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Box 1: BAJUS Price Determination */}
            <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg">
                ১
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
                বাংলাদেশে স্বর্ণের দাম কীভাবে নির্ধারণ করা হয়?
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                বাংলাদেশে স্বর্ণের দাম নির্ধারণের ক্ষেত্রে সাধারণত সবচেয়ে গুরুত্বপূর্ণ ভূমিকা পালন করে থাকে বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS)। আন্তর্জাতিক বাজারে Gold Spot Price, মার্কিন ডলারের বিনিময় হার (USD Exchange Rate), আমদানি ব্যয়, স্থানীয় বাজারের চাহিদা (Demand) এবং অন্যান্য অর্থনৈতিক বিষয় বিবেচনা করে বাজুস নতুন মূল্য ঘোষণা করে থাকে।
              </p>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                এই কারণে স্বর্ণের দাম প্রতিদিন একই থাকে না। আন্তর্জাতিক বাজারে পরিবর্তন হলে আজকের স্বর্ণের দাম প্রতিদিনের স্বর্ণের দামেও পরিবর্তন আসতে পারে।
              </p>
            </div>

            {/* Box 2: 22 Karat Gold Search Popularity */}
            <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg">
                ২
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
                ২২ ক্যারেট স্বর্ণের দাম কেন সবচেয়ে বেশি খোঁজা হয়?
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                বাংলাদেশে গহনা তৈরির ক্ষেত্রে ২২ ক্যারেট সোনা সবচেয়ে বেশি ব্যবহার করা হয়। তাই ২২ ক্যারেট স্বর্ণের দাম, ২২ ক্যারেট সোনার দাম, ২২ ক্যারেট সোনার দাম ভরি, এবং 22K Gold Price in Bangladesh সবচেয়ে বেশি বাংলাদেশের মানুষ সার্চ করে থাকে।
              </p>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                ২২ ক্যারেট সোনা প্রায় ৯১.৬৭% বিশুদ্ধ (Pure) Gold থাকে এবং বাকি অংশে অন্যান্য ধাতু মিশ্রিত থাকে, যা গহনাকে আরও মজবুত ও দীর্ঘস্থায়ী করে।
              </p>
            </div>

          </div>

          {/* Box 3: Karat Differences */}
          <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-8 space-y-4 shadow-sm">
            <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm font-bold">৩</span>
              ১৮ ক্যারেট ,২১ ক্যারেট ও ২২ ক্যারেট সোনার পার্থক্য কি ?
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              বাংলাদেশে সাধারণত ১৮K, ২১K, ২২K এবং Traditional Gold প্রচলিত আছে।
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-zinc-200/60 dark:border-zinc-800 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                <strong className="text-amber-600 dark:text-amber-400 block mb-0.5">২২ ক্যারেট (916):</strong> গহনার জন্য সবচেয়ে জনপ্রিয়।
              </div>
              <div className="bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-zinc-200/60 dark:border-zinc-800 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                <strong className="text-amber-600 dark:text-amber-400 block mb-0.5">২১ ক্যারেট:</strong> কিছু বিশেষ ডিজাইনের গহনায় ব্যবহৃত হয়।
              </div>
              <div className="bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-zinc-200/60 dark:border-zinc-800 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                <strong className="text-amber-600 dark:text-amber-400 block mb-0.5">১৮ ক্যারেট (750):</strong> ডায়মন্ড বা স্টোন সেটিং জুয়েলারিতে বেশি ব্যবহৃত হয়।
              </div>
              <div className="bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-zinc-200/60 dark:border-zinc-800 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                <strong className="text-amber-600 dark:text-amber-400 block mb-0.5">Traditional Gold:</strong> স্থানীয় বাজারের বিশেষ ধরনের সোনা।
              </div>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pt-2">
              অনেকেই ২১ ক্যারেট সোনার দাম ২০২৬ বাংলাদেশ সম্পর্কেও জানতে চান। বিভিন্ন ক্যারেটের সোনার দাম আলাদা হওয়ায় কেনার আগে বর্তমান মূল্য যাচাই করা গুরুত্বপূর্ণ।
            </p>
          </div>

          {/* Calculations Grid (Box 4 & 5) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Box 4: 1 Vori Calculation */}
            <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 space-y-3 shadow-sm">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm font-bold">৪</span>
                ১ ভরি সোনার দাম কীভাবে হিসাব করা হয়?
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                বাংলাদেশে সাধারণত সোনার দাম ভরি (Vori) হিসেবে প্রকাশ করা হয়।
              </p>
              <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-center text-amber-700 dark:text-amber-300 font-bold text-sm">
                ১ ভরি = ১১.৬৬৪ গ্রাম
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                অনেক ব্যবহারকারী ১ ভরি সোনার দাম কত অথবা স্বর্ণের দাম ভরি লিখে সার্চ করেন। যদি কোনো সময় প্রতি গ্রাম মূল্য জানা থাকে, তাহলে সেটিকে ১১.৬৬৪ দ্বারা গুণ করলেই আনুমানিক প্রতি ভরির মূল্য জানা যাবে।
              </p>
            </div>

            {/* Box 5: 1 Ana Calculation */}
            <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 space-y-3 shadow-sm">
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm font-bold">৫</span>
                ১ আনা সোনার দাম কীভাবে বের করা যায়?
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                বাংলাদেশে এখনো অনেকেই ১ আনা সোনার দাম কত জানতে চান। হিসাব অনুযায়ী—
              </p>
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-center text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                ১ ভরি = ১৬ আনা (১ আনার দাম = ১ ভরির দাম ÷ ১৬)
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                এভাবে খুব সহজেই যেকোনো সময় ১ আনার আনুমানিক মূল্য হিসাব করতে পারবেন।
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-zinc-50 dark:bg-zinc-900/40 py-12 border-t border-zinc-100 dark:border-zinc-800/40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
              সাধারণ জিজ্ঞাসা (FAQ)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              বাংলাদেশে স্বর্ণের দাম, হিসাব ও কেনাকাটা সম্পর্কিত সচরাচর প্রশ্নের উত্তর
            </p>
          </div>

          <div className="space-y-3">
            {(() => {
              const currentBdDateStr = (() => {
                if (bdTime.date) return bdTime.date;
                try {
                  return new Intl.DateTimeFormat("bn-BD", {
                    timeZone: "Asia/Dhaka",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    weekday: "long"
                  }).format(new Date());
                } catch (e) {
                  return "বৃহস্পতিবার, ৬ আগস্ট, ২০২৬";
                }
              })();

              const p22k = convertToBanglaDigits(Math.round(rates["22k"]?.pricePerVhori || 223074).toLocaleString("en-US"));
              const p21k = convertToBanglaDigits(Math.round(rates["21k"]?.pricePerVhori || 212950).toLocaleString("en-US"));
              const p18k = convertToBanglaDigits(Math.round(rates["18k"]?.pricePerVhori || 182550).toLocaleString("en-US"));

              const faqItems = [
                {
                  q: "২২ ক্যারেট সোনার দাম কত আজকে ?",
                  a: `বাজুসের সর্বশেষ ঘোষণা অনুযায়ী, ${currentBdDateStr}. অর্থাৎ আজকে ২২ ক্যারেট স্বর্ণের দাম প্রতি ভরি ${p22k} টাকা নির্ধারিত হয়েছে।`,
                },
                {
                  q: "২১ ক্যারেট সোনার দাম কত ২০২৬ বাংলাদেশ?",
                  a: `বাজুসের সর্বশেষ ঘোষণা অনুযায়ী, ${currentBdDateStr}. অর্থাৎ আজকে ২১ ক্যারেট স্বর্ণের দাম প্রতি ভরি ${p21k} টাকা নির্ধারিত হয়েছে।`,
                },
                {
                  q: "১৮ ক্যারেট সোনার দাম কত আজকে ?",
                  a: `বাজুসের সর্বশেষ ঘোষণা অনুযায়ী, ${currentBdDateStr}. অর্থাৎ আজকে ১৮ ক্যারেট স্বর্ণের দাম প্রতি ভরি ${p18k} টাকা নির্ধারিত হয়েছে।`,
                },
                {
                  q: "আজকের স্বর্ণের দাম কোথায় দেখতে পারি?",
                  a: "আমাদের এই goldmonitor.org ওয়েবসাইটে আজকের স্বর্ণের দাম, Gold Price in Bangladesh Today এবং বিভিন্ন ক্যারেটের সর্বশেষ মূল্য সহজেই দেখতে পারবেন।",
                },
                {
                  q: "Gold Price in Bangladesh কি প্রতিদিন পরিবর্তন হয়?",
                  a: "হ্যাঁ। আন্তর্জাতিক বাজার, ডলারের রেট এবং BAJUS-এর ঘোষণার ওপর ভিত্তি করে দাম পরিবর্তিত হতে পারে।",
                },
                {
                  q: "১ ভরি সোনার দাম কীভাবে হিসাব করা হয়?",
                  a: "১ ভরি = ১১.৬৬৪ গ্রাম। প্রতি গ্রাম মূল্য জানা থাকলে সেটিকে ১১.৬৬৪ দ্বারা গুণ করলে আনুমানিক প্রতি ভরির দাম পাওয়া যায়।",
                },
                {
                  q: "১ আনা সোনার দাম কীভাবে বের করব?",
                  a: "১ ভরি = ১৬ আনা। তাই প্রতি ভরির দামকে ১৬ দিয়ে ভাগ করলে ১ আনার আনুমানিক মূল্য পাওয়া যায়।",
                },
                {
                  q: "বাংলাদেশে কোন ক্যারেটের সোনা সবচেয়ে বেশি বিক্রি হয়?",
                  a: "বাংলাদেশে গহনার জন্য ২২ ক্যারেট সোনা সবচেয়ে জনপ্রিয় এবং সবচেয়ে বেশি ব্যবহৃত হয়।",
                },
                {
                  q: "সোনা কেনার সময় কী কী বিষয় অবশ্যই যাচাই করা উচিত?",
                  a: "Hallmark, বিশুদ্ধতা, ওজন, Invoice, Making Charge, VAT এবং বিক্রেতার বিশ্বাসযোগ্যতা অবশ্যই যাচাই করা উচিত।",
                },
                {
                  q: "BAJUS মানে কি?",
                  a: "BAJUS এর পূর্ণরূপ হলো বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন। এটি বাংলাদেশের জুয়েলারি ব্যবসায়ীদের একমাত্র সংগঠন যারা নিয়মিত স্বর্ণের দাম নির্ধারণ করে।",
                },
              ];

              return faqItems.map((faq, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden shadow-sm transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full flex justify-between items-center p-4 sm:p-5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer animate-none"
                  >
                    <span className="font-bold text-sm sm:text-base text-zinc-900 dark:text-white pr-4">
                      {faq.q}
                    </span>
                    <span className={`transform transition-transform duration-200 ${openFaq === idx ? "rotate-180 text-amber-500" : "text-zinc-400"}`}>
                      <span className="material-symbols-outlined">expand_more</span>
                    </span>
                  </button>
                  <AnimatePresence>
                    {openFaq === idx && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ));
            })()}
          </div>
        </div>
      </section>

      {/* Shared Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
