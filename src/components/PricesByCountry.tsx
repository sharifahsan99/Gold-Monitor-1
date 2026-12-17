import React, { useState, useMemo, useEffect, useRef } from "react";
import { 
  Search, Globe, ChevronDown, ChevronUp, ChevronRight, TrendingUp, TrendingDown, 
  ArrowUp, ArrowDown, RefreshCw, Shield, ShieldCheck, Zap, Clock, Coins, MapPin, 
  Award, Newspaper, HelpCircle, ArrowRight, Home, ChevronRight as ChevronRightIcon, X
} from "lucide-react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import CountryFlag from "./CountryFlag";
import Breadcrumb from "./Breadcrumb";
import { initialCountries } from "../data";
import { CountryData } from "../types";
import { SUPPORTED_COUNTRY_GEO_MAP } from "../lib/geoRouter";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { 
  getStoredBangladeshRates, 
  subscribeToGoldPriceUpdates, 
  BangladeshGoldSyncData,
  getStoredIndiaRates,
  subscribeToIndiaGoldPriceUpdates,
  IndiaGoldSyncData,
  getStoredGlobalCountryRates,
  fetchAndSyncGlobalCountryRates,
  subscribeToGlobalCountryRates,
  GlobalCountryRatesMap
} from "../lib/goldPriceSync";
import { getLocalNewsArticles, NewsArticleItem } from "../lib/newsStore";

const ALPHABET = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

interface PricesByCountryProps {
  onNavigateToScreen: (screenId: string, specificPath?: string) => void;
}

// Gold Ingot Icon to match mockup design
const GoldIngotIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    className={`inline-block shrink-0 ${className}`} 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M4.5 9L7.5 4.5H16.5L19.5 9L17.5 19H6.5L4.5 9Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1" />
    <path d="M7.5 4.5L9.5 9H14.5L16.5 4.5H7.5Z" fill="#FCD34D" />
    <path d="M4.5 9H19.5L17.5 19H6.5L4.5 9Z" fill="#F59E0B" opacity="0.9" />
    <path d="M8 11.5H16V13H8V11.5Z" fill="#FFFBEB" opacity="0.7" />
  </svg>
);

// Regional SVG Map Silhouettes
const NorthAmericaMapIcon = ({ className = "w-16 h-16" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" fill="currentColor" className={className} aria-hidden="true">
    <path d="M35 15 C45 12, 60 14, 72 20 C78 24, 75 32, 68 36 C64 42, 65 48, 62 55 C58 60, 52 64, 48 72 C44 78, 42 85, 38 90 C36 88, 38 80, 42 75 C45 68, 46 62, 42 58 C35 52, 28 50, 24 42 C20 35, 22 25, 28 20 Z" opacity="0.85" />
    <path d="M70 10 C75 8, 85 12, 88 18 C86 22, 78 24, 74 18 Z" opacity="0.7" />
    <path d="M18 20 C22 18, 25 24, 20 28 C16 26, 15 22, 18 20 Z" opacity="0.6" />
  </svg>
);

const EuropeMapIcon = ({ className = "w-16 h-16" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" fill="currentColor" className={className} aria-hidden="true">
    <path d="M25 45 C28 40, 32 38, 38 40 C42 44, 48 42, 54 38 C60 35, 68 38, 72 44 C76 52, 74 62, 68 68 C60 74, 52 75, 45 70 C40 65, 35 68, 30 65 C24 60, 22 52, 25 45 Z" opacity="0.85" />
    <path d="M22 35 C20 28, 26 22, 32 25 C30 32, 26 36, 22 35 Z" opacity="0.75" />
    <path d="M48 18 C52 14, 62 16, 65 24 C62 30, 55 32, 50 26 Z" opacity="0.7" />
  </svg>
);

const AsiaPacificMapIcon = ({ className = "w-16 h-16" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20 25 C35 18, 65 15, 80 28 C85 38, 82 52, 75 60 C68 68, 55 70, 45 65 C38 60, 32 68, 25 58 C18 48, 15 35, 20 25 Z" opacity="0.85" />
    <path d="M35 62 C38 68, 42 75, 38 82 C34 78, 32 70, 35 62 Z" opacity="0.75" />
    <path d="M68 70 C75 65, 85 70, 88 80 C82 88, 70 88, 66 78 Z" opacity="0.8" />
  </svg>
);

const MiddleEastMapIcon = ({ className = "w-16 h-16" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" fill="currentColor" className={className} aria-hidden="true">
    <path d="M30 25 C45 20, 60 22, 70 30 C75 38, 70 48, 65 55 C60 62, 62 72, 55 80 C48 85, 40 82, 36 72 C32 62, 25 58, 24 45 C22 35, 25 28, 30 25 Z" opacity="0.85" />
    <path d="M62 42 C68 40, 72 45, 68 50 C62 48, 60 45, 62 42 Z" opacity="0.75" />
  </svg>
);

const getAllCountriesDirectory = (): CountryData[] => {
  const map: Record<string, CountryData> = {};
  initialCountries.forEach((c) => {
    map[c.code] = { ...c };
  });

  const parseNum = (val: any, fallback: number = 0): number => {
    if (typeof val === "number" && !isNaN(val)) return val;
    if (!val) return fallback;
    const match = String(val).replace(/,/g, "").match(/[0-9]+(\.[0-9]+)?/);
    return match && match[0] ? parseFloat(match[0]) : fallback;
  };

  Object.keys(COUNTRY_SEO_CONFIGS).forEach((code) => {
    const seo = COUNTRY_SEO_CONFIGS[code];
    if (!map[code]) {
      const p24 = parseNum((seo.rates as any)?.p24k || (seo.rates as any)?.["24k"], 75.32);
      const p22 = parseNum((seo.rates as any)?.p22k || (seo.rates as any)?.["22k"], (p24 * 22) / 24);
      const p21 = parseNum((seo.rates as any)?.p21k || (seo.rates as any)?.["21k"], (p24 * 21) / 24);
      const p18 = parseNum((seo.rates as any)?.p18k || (seo.rates as any)?.["18k"], (p24 * 18) / 24);
      const silver = parseNum((seo.rates as any)?.silver, 1.0);

      map[code] = {
        code: seo.code,
        name: seo.name,
        currency: seo.currencyCode,
        symbol: seo.currencySymbol,
        prices: {
          "24K": p24,
          "22K": p22,
          "21K": p21,
          "18K": p18,
          Silver: silver,
        },
        status: "ACTIVE",
        trendPercent: 0.45,
        source: seo.marketInfo?.exchange || "Bullion Market",
        visitors: 1500,
        revenue: 600,
      };
    }
  });

  return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
};

// Top 10 initial countries displayed in the A-Z grid matching the desktop mockup
const TOP_10_COUNTRY_CODES = ["US", "IN", "CA", "GB", "AU", "AE", "SA", "CN", "JP", "DE"];

const REGION_COUNTRIES_MAP: Record<string, string[]> = {
  "north america": ["US", "CA", "MX"],
  "europe": ["GB", "DE", "FR", "IT", "ES", "AT", "CH", "SK", "DK", "SE", "NO", "FI", "PL", "CZ", "HU", "RO", "BG", "GR", "PT", "IE", "NL", "BE"],
  "asia pacific": ["IN", "JP", "AU", "SG", "MY", "BD", "CN", "AF", "TH", "PK", "LK", "NP", "PH", "VN", "ID", "KR", "NZ"],
  "middle east": ["AE", "SA", "TR", "QA", "KW", "OM", "BH", "EG", "IL", "JO", "LB", "IQ"]
};

export default function PricesByCountry({ onNavigateToScreen }: PricesByCountryProps) {
  const [countries] = useState<CountryData[]>(getAllCountriesDirectory);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCurrency, setSelectedCurrency] = useState("All Currencies");
  const [selectedLetter, setSelectedLetter] = useState<string>("All");
  const [showAllCountries, setShowAllCountries] = useState(false);

  // Accordions state for bottom FAQ
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Live Bangladesh sync rates
  const [bdSyncData, setBdSyncData] = useState<BangladeshGoldSyncData>(() => getStoredBangladeshRates());

  // Live India sync rates
  const [indiaSyncData, setIndiaSyncData] = useState<IndiaGoldSyncData>(() => getStoredIndiaRates());

  // Live Global country rates
  const [globalRatesMap, setGlobalRatesMap] = useState<GlobalCountryRatesMap>(() => getStoredGlobalCountryRates());

  // Latest news from CMS store
  const [newsArticles, setNewsArticles] = useState<NewsArticleItem[]>(() => {
    const list = getLocalNewsArticles();
    return list.slice(0, 3);
  });

  const countriesSectionRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Gold Prices by Country - Global Live Gold Rate Index | GoldMonitor";

    const unsubscribeBd = subscribeToGoldPriceUpdates((updated) => {
      setBdSyncData(updated);
    });
    const unsubscribeIndia = subscribeToIndiaGoldPriceUpdates((updated) => {
      setIndiaSyncData(updated);
    });
    const unsubscribeGlobal = subscribeToGlobalCountryRates((updated) => {
      setGlobalRatesMap(updated);
    });

    // Sync on mount
    const freshGlobal = fetchAndSyncGlobalCountryRates();
    setGlobalRatesMap(freshGlobal);

    // Auto update every 1 hour (3600000 ms)
    const hourlyInterval = setInterval(() => {
      fetchAndSyncGlobalCountryRates();
    }, 3600000);

    return () => {
      unsubscribeBd();
      unsubscribeIndia();
      unsubscribeGlobal();
      clearInterval(hourlyInterval);
    };
  }, []);

  // Helper to dynamically calculate price, unit, currency symbol and change for any country
  const getDynamicPriceData = (code: string, fallbackName?: string) => {
    const cCode = (code || "").toUpperCase();

    // 1. United States
    if (cCode === "US" || fallbackName?.toLowerCase() === "united states") {
      const rawGram = globalRatesMap["US"]?.rates?.["24k"] || 76.6945;
      const oz = rawGram * 31.1034768;
      const change = globalRatesMap["US"]?.rates?.changePct || "+0.45%";
      const isUp = globalRatesMap["US"]?.rates?.isUp !== false;
      return {
        priceStr: `$${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "USD",
        currencyDisplay: "USD ($)",
        changePct: change,
        isUp
      };
    }

    // 2. India (Unit: /gm)
    if (cCode === "IN" || fallbackName?.toLowerCase() === "india") {
      const gram = indiaSyncData?.rates?.["24k"]?.pricePerGram || globalRatesMap["IN"]?.rates?.["24k"] || 6742.50;
      const change = indiaSyncData?.rates?.["24k"]?.changePct || "+0.38%";
      const isUp = indiaSyncData?.rates?.["24k"]?.isUp !== false;
      return {
        priceStr: `₹${gram.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/gm",
        currencyCode: "INR",
        currencyDisplay: "INR (₹)",
        changePct: change,
        isUp
      };
    }

    // 3. Bangladesh (Unit: /gm)
    if (cCode === "BD" || fallbackName?.toLowerCase() === "bangladesh") {
      const gram = bdSyncData?.rates?.["22k"]?.pricePerGram || 11450;
      return {
        priceStr: `৳${gram.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/gm",
        currencyCode: "BDT",
        currencyDisplay: "BDT (৳)",
        changePct: "+0.40%",
        isUp: true
      };
    }

    // 4. Canada
    if (cCode === "CA") {
      const gram = globalRatesMap["CA"]?.rates?.["24k"] || 104.207;
      const oz = gram * 31.1034768;
      return {
        priceStr: `C$${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "CAD",
        currencyDisplay: "CAD (C$)",
        changePct: globalRatesMap["CA"]?.rates?.changePct || "+0.42%",
        isUp: true
      };
    }

    // 5. United Kingdom
    if (cCode === "GB") {
      const gram = globalRatesMap["GB"]?.rates?.["24k"] || 58.267;
      const oz = gram * 31.1034768;
      return {
        priceStr: `£${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "GBP",
        currencyDisplay: "GBP (£)",
        changePct: globalRatesMap["GB"]?.rates?.changePct || "+0.35%",
        isUp: true
      };
    }

    // 6. Australia
    if (cCode === "AU") {
      const gram = globalRatesMap["AU"]?.rates?.["24k"] || 114.707;
      const oz = gram * 31.1034768;
      return {
        priceStr: `A$${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "AUD",
        currencyDisplay: "AUD (A$)",
        changePct: globalRatesMap["AU"]?.rates?.changePct || "+0.32%",
        isUp: true
      };
    }

    // 7. UAE
    if (cCode === "AE") {
      const gram = globalRatesMap["AE"]?.rates?.["24k"] || 281.524;
      const oz = gram * 31.1034768;
      return {
        priceStr: `د.إ${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "AED",
        currencyDisplay: "AED (د.إ)",
        changePct: globalRatesMap["AE"]?.rates?.changePct || "+0.28%",
        isUp: true
      };
    }

    // 8. Saudi Arabia
    if (cCode === "SA") {
      const gram = globalRatesMap["SA"]?.rates?.["24k"] || 287.659;
      const oz = gram * 31.1034768;
      return {
        priceStr: `﷼${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "SAR",
        currencyDisplay: "SAR (﷼)",
        changePct: globalRatesMap["SA"]?.rates?.changePct || "+0.30%",
        isUp: true
      };
    }

    // 9. China
    if (cCode === "CN") {
      const gram = globalRatesMap["CN"]?.rates?.["24k"] || 554.234;
      const oz = gram * 31.1034768;
      return {
        priceStr: `¥${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "CNY",
        currencyDisplay: "CNY (¥)",
        changePct: globalRatesMap["CN"]?.rates?.changePct || "+0.35%",
        isUp: true
      };
    }

    // 10. Japan
    if (cCode === "JP") {
      const gram = globalRatesMap["JP"]?.rates?.["24k"] || 7840.672;
      const oz = gram * 31.1034768;
      return {
        priceStr: `¥${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "JPY",
        currencyDisplay: "JPY (¥)",
        changePct: globalRatesMap["JP"]?.rates?.changePct || "+0.25%",
        isUp: true
      };
    }

    // 11. Germany
    if (cCode === "DE") {
      const gram = globalRatesMap["DE"]?.rates?.["24k"] || 66.986;
      const oz = gram * 31.1034768;
      return {
        priceStr: `€${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: "EUR",
        currencyDisplay: "EUR (€)",
        changePct: globalRatesMap["DE"]?.rates?.changePct || "+0.31%",
        isUp: true
      };
    }

    // 12. Generic Global Rate Map lookup
    const detail = globalRatesMap[cCode];
    if (detail && detail.rates?.["24k"]) {
      const gram = detail.rates["24k"];
      const oz = gram * 31.1034768;
      const sym = detail.currencySymbol?.trim() || "$";
      const change = detail.rates.changePct || "+0.32%";
      const isUp = detail.rates.isUp !== false;
      return {
        priceStr: `${sym}${oz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        unit: "/oz",
        currencyCode: detail.currencyCode,
        currencyDisplay: `${detail.currencyCode} (${sym})`,
        changePct: change,
        isUp
      };
    }

    // Fallback based on country object
    return {
      priceStr: `$2,385.45`,
      unit: "/oz",
      currencyCode: "USD",
      currencyDisplay: "USD ($)",
      changePct: "+0.30%",
      isUp: true
    };
  };

  // Filter countries for directory
  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const regionCodes = q && REGION_COUNTRIES_MAP[q] ? REGION_COUNTRIES_MAP[q] : null;

    return countries.filter((c) => {
      const matchesSearch = !q || 
                            c.name.toLowerCase().includes(q) || 
                            c.code.toLowerCase().includes(q) ||
                            (regionCodes && regionCodes.includes(c.code));

      let matchesCurrency = true;
      if (selectedCurrency !== "All Currencies") {
        if (selectedCurrency.includes("USD")) matchesCurrency = c.currency === "USD" || c.code === "US";
        else if (selectedCurrency.includes("EUR")) matchesCurrency = c.currency === "EUR" || ["DE", "FR", "IT", "ES"].includes(c.code);
        else if (selectedCurrency.includes("GBP")) matchesCurrency = c.currency === "GBP" || c.code === "GB";
        else if (selectedCurrency.includes("INR")) matchesCurrency = c.currency === "INR" || c.code === "IN";
        else if (selectedCurrency.includes("CAD")) matchesCurrency = c.currency === "CAD" || c.code === "CA";
        else if (selectedCurrency.includes("AUD")) matchesCurrency = c.currency === "AUD" || c.code === "AU";
        else if (selectedCurrency.includes("AED")) matchesCurrency = c.currency === "AED" || c.code === "AE";
        else if (selectedCurrency.includes("SAR")) matchesCurrency = c.currency === "SAR" || c.code === "SA";
      }

      let matchesLetter = true;
      if (selectedLetter !== "All") {
        matchesLetter = c.name.toUpperCase().startsWith(selectedLetter);
      }

      return matchesSearch && matchesCurrency && matchesLetter;
    });
  }, [countries, searchQuery, selectedCurrency, selectedLetter]);

  // If on default view (no search, All currencies, All letters, !showAllCountries), display the top 10 from mockup
  const displayedCountries = useMemo(() => {
    const isDefaultView = searchQuery === "" && selectedCurrency === "All Currencies" && selectedLetter === "All" && !showAllCountries;
    
    if (isDefaultView) {
      // Find the top 10 countries matching the desktop mockup
      const top10 = TOP_10_COUNTRY_CODES.map(code => countries.find(c => c.code === code)).filter(Boolean) as CountryData[];
      if (top10.length >= 10) return top10;
      return filteredCountries.slice(0, 10);
    }
    
    return showAllCountries ? filteredCountries : filteredCountries.slice(0, 10);
  }, [countries, filteredCountries, searchQuery, selectedCurrency, selectedLetter, showAllCountries]);

  const handleCountryClick = (code: string) => {
    const cCode = (code || "").toUpperCase();
    if (SUPPORTED_COUNTRY_GEO_MAP[cCode]) {
      onNavigateToScreen(SUPPORTED_COUNTRY_GEO_MAP[cCode].screenId);
      return;
    }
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
      JP: "japan",
      CN: "china",
      DE: "germany",
    };
    if (map[cCode]) {
      onNavigateToScreen(map[cCode]);
      return;
    }
    // Default fallback
    onNavigateToScreen("usa");
  };

  const handleSelectRegionCard = (regionName: string) => {
    setSelectedLetter("All");
    setSelectedCurrency("All Currencies");
    setSearchQuery(regionName);
    setShowAllCountries(true);
    if (countriesSectionRef.current) {
      countriesSectionRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-zinc-950 text-slate-800 dark:text-zinc-200 transition-colors">
      {/* Schema.org Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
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
                  }
                ]
              },
              {
                "@type": "WebPage",
                "@id": "https://goldmonitor.org/countries",
                "url": "https://goldmonitor.org/countries",
                "name": "Gold Prices by Country - Real-Time Global Gold Rate Directory",
                "description": "Live gold prices by country across 100+ nations. Compare 24K, 22K, 21K, 18K gold rates per gram, ounce, and tola with accurate local currencies.",
                "publisher": {
                  "@type": "Organization",
                  "name": "GoldMonitor",
                  "url": "https://goldmonitor.org"
                }
              }
            ]
          }).replace(/</g, "\\u003c")
        }}
      />

      {/* Primary Header (Exact match, intact as requested) */}
      <HeaderNavbar
        activeScreen="countries"
        onNavigateToScreen={onNavigateToScreen}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">

        {/* Breadcrumb Navigation: Home > Countries */}
        <Breadcrumb
          onNavigateToScreen={onNavigateToScreen}
          items={[
            { label: "Home", screen: "prices" },
            { label: "Countries", isCurrent: true }
          ]}
        />

        {/* Hero Section - Mobile-First Responsive Spot Gold Card & Editorial Intro */}
        <section className="relative rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-7 lg:p-9 shadow-xs overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
            {/* Left Column: Heading & Description */}
            <div className="lg:col-span-7 space-y-2.5 sm:space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[11px] sm:text-xs font-bold uppercase tracking-wider font-mono">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>LIVE GOLD PRICE</span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-[#0B192C] dark:text-white tracking-tight leading-tight">
                Track Real-Time Gold Prices{" "}
                <span className="relative inline-block text-[#d97706] dark:text-amber-400">
                  Worldwide
                  <svg
                    className="absolute -bottom-1 sm:-bottom-1.5 left-0 w-full h-2 sm:h-2.5 text-[#d97706] dark:text-amber-400"
                    viewBox="0 0 200 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                  >
                    <path d="M2 9.5C50 3.5 150 2 198 8.5C160 11 80 11.5 2 9.5Z" fill="currentColor" />
                  </svg>
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed font-normal max-w-xl">
                Get the latest gold prices in 24K, 22K, 21K and 18K across countries, with live charts, historical data, and market insights. Accurate. Reliable. Global.
              </p>
            </div>

            {/* Right Column: Live Dynamic Spot Gold Card (Optimized for Mobile & Desktop) */}
            <div className="lg:col-span-5 min-w-0">
              <div className="bg-slate-50/70 sm:bg-white dark:bg-zinc-850 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-zinc-800 p-3.5 sm:p-5 shadow-xs space-y-3 sm:space-y-3.5">
                {/* Header: Spot Gold info + Live Spot Badge */}
                <div className="flex items-start sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 shadow-2xs">
                      <Coins className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <h2 className="font-bold text-sm sm:text-lg text-slate-900 dark:text-white leading-tight whitespace-nowrap">
                          Spot Gold
                        </h2>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono whitespace-nowrap">
                          XAU / USD
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                        LBMA &amp; COMEX Benchmark
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-xs font-bold font-mono whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>LIVE SPOT</span>
                  </div>
                </div>

                {/* Spot Rate & 24h Change */}
                <div className="space-y-1 pt-0.5 border-t border-slate-200/70 dark:border-zinc-800/80 sm:border-t-0 sm:pt-0">
                  <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-mono">
                    SPOT RATE (1 TROY OZ)
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-[26px] sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono tabular-nums leading-none">
                        ${spotMetrics.spotGoldPriceOz.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-zinc-400 font-mono">USD</span>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] sm:text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
                          spotMetrics.isSpotUp
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {spotMetrics.isSpotUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        {spotMetrics.spotChangePct}
                      </span>
                      <p className={`text-[11px] font-mono tabular-nums whitespace-nowrap ${spotMetrics.isSpotUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                        {spotMetrics.spotChangeDollarText} (24h)
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3-column stats bar: 1 Gram 24K, 1 Tola, Spot Silver */}
                <div className="bg-white sm:bg-slate-50/80 dark:bg-zinc-800/60 rounded-xl py-2.5 px-1.5 sm:p-3 border border-slate-200/80 sm:border-slate-100 dark:border-zinc-800">
                  <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-zinc-700 text-center">
                    <div className="px-1 sm:px-2 min-w-0">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                        1 Gram 24K
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                        ${spotMetrics.spotGram24k.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="px-1 sm:px-2 min-w-0">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                        1 Tola
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                        ${spotMetrics.spotTola.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="px-1 sm:px-2 min-w-0">
                      <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                        Spot Silver
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                        ${spotMetrics.spotSilver.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/oz
                      </p>
                    </div>
                  </div>
                </div>

                {/* 24h Low / High range bar */}
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                    <span className="whitespace-nowrap">
                      24h Low: <strong className="text-slate-800 dark:text-zinc-200 font-bold">${spotMetrics.spotLow24h.toFixed(2)}</strong>
                    </span>
                    <span className="whitespace-nowrap">
                      24h High: <strong className="text-slate-800 dark:text-zinc-200 font-bold">${spotMetrics.spotHigh24h.toFixed(2)}</strong>
                    </span>
                  </div>
                  <div className="h-2 sm:h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-zinc-800 overflow-hidden relative">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-500 transition-all duration-500"
                      style={{ width: `${spotMetrics.spotRangePercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Search & Filter Bar */}
        <section className="bg-white dark:bg-zinc-900 p-2 sm:p-2.5 rounded-2xl border border-slate-200/90 dark:border-zinc-800 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-2.5 items-center">
            {/* Professional Integrated Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowAllCountries(true);
                }}
                placeholder="Search country by name or code (e.g. United States, India, Canada...)"
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-md cursor-pointer transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Currency Dropdown */}
            <div className="w-full sm:w-56 relative shrink-0">
              <select 
                value={selectedCurrency}
                onChange={(e) => {
                  setSelectedCurrency(e.target.value);
                  setShowAllCountries(true);
                }}
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all cursor-pointer"
              >
                <option value="All Currencies">All Currencies</option>
                <option value="USD ($)">USD ($)</option>
                <option value="EUR (€)">EUR (€)</option>
                <option value="GBP (£)">GBP (£)</option>
                <option value="INR (₹)">INR (₹)</option>
                <option value="CAD (C$)">CAD (C$)</option>
                <option value="AUD (A$)">AUD (A$)</option>
                <option value="AED (د.إ)">AED (د.إ)</option>
                <option value="SAR (﷼)">SAR (﷼)</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Reset Filters Button (appears when active filters exist) */}
            {(searchQuery || selectedCurrency !== "All Currencies" || selectedLetter !== "All") && (
              <button 
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCurrency("All Currencies");
                  setSelectedLetter("All");
                  setShowAllCountries(false);
                }}
                className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 rounded-xl font-semibold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </section>

        {/* Section: Countries (A–Z) with Alphabet Bar & 5-Column Grid */}
        <section ref={countriesSectionRef} className="space-y-4 sm:space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B192C] dark:text-white tracking-tight">
                Countries (A–Z)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                Browse gold prices by country. Click on a country to view detailed gold rates, charts, history and more.
              </p>
            </div>

            {/* Mobile Alphabet Selector */}
            <div className="md:hidden flex items-center gap-2 self-start">
              <label htmlFor="mobile-letter-select" className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                Filter Letter:
              </label>
              <div className="relative">
                <select
                  id="mobile-letter-select"
                  value={selectedLetter}
                  onChange={(e) => {
                    setSelectedLetter(e.target.value);
                    setShowAllCountries(true);
                  }}
                  className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-850 text-xs font-bold text-[#0B192C] dark:text-white"
                >
                  {ALPHABET.map((letter) => (
                    <option key={letter} value={letter}>{letter}</option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Desktop Alphabet Bar (Matches Mockup) */}
          <div className="hidden md:flex flex-wrap items-center gap-1.5 p-2 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/90 dark:border-zinc-800 shadow-2xs">
            {ALPHABET.map((letter) => {
              const isSelected = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  onClick={() => {
                    setSelectedLetter(letter);
                    setShowAllCountries(true);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#C8A23B] text-white shadow-xs"
                      : "bg-transparent text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          {/* Dynamic Countries Grid (5 Columns on Desktop, Responsive on Mobile) */}
          {displayedCountries.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800">
              <Globe className="w-12 h-12 text-slate-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-base font-bold text-slate-700 dark:text-zinc-300">No countries found</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting your search query or currency filter.</p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCurrency("All Currencies");
                  setSelectedLetter("All");
                }}
                className="mt-4 px-4 py-2 bg-[#0B192C] text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-[#132A4A] transition-colors"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
              {displayedCountries.map((country) => {
                const priceData = getDynamicPriceData(country.code, country.name);
                const targetPath = SUPPORTED_COUNTRY_GEO_MAP[country.code]?.path || `/${country.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-gold-price`;

                return (
                  <a
                    key={country.code}
                    href={targetPath}
                    onClick={(e) => {
                      e.preventDefault();
                      handleCountryClick(country.code);
                    }}
                    className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-500 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex items-center justify-between no-underline"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Circular Country Flag */}
                      <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 flex items-center justify-center shadow-2xs">
                        <CountryFlag 
                          code={country.code} 
                          countryName={country.name} 
                          className="w-full h-full object-cover scale-125" 
                        />
                      </div>

                      {/* Country Info & Dynamic Price */}
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#0B192C] dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {country.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium truncate">
                          {priceData.currencyDisplay}
                        </p>
                        
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <GoldIngotIcon className="w-3.5 h-3.5" />
                          <span className="font-mono font-extrabold text-xs sm:text-sm text-[#0B192C] dark:text-white">
                            {priceData.priceStr}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">
                            {priceData.unit}
                          </span>
                        </div>

                        {/* Trend Indicator */}
                        <div className="flex items-center gap-0.5 mt-1">
                          <span className={`text-[10px] font-bold ${priceData.isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                            {priceData.isUp ? "▲" : "▼"} {priceData.changePct}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Chevron */}
                    <ChevronRight className="w-4 h-4 text-slate-300 dark:text-zinc-600 group-hover:text-slate-600 dark:group-hover:text-zinc-300 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                  </a>
                );
              })}
            </div>
          )}

          {/* View All / Collapse Button */}
          {filteredCountries.length > 10 && (
            <div className="pt-2 text-center">
              <button
                onClick={() => setShowAllCountries(!showAllCountries)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-850 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs sm:text-sm font-bold text-[#0B192C] dark:text-white shadow-2xs hover:shadow-xs transition-all cursor-pointer"
              >
                <span>{showAllCountries ? "Show Less" : "View All Countries"}</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-500" />
              </button>
            </div>
          )}
        </section>

        {/* Section 2: Gold Prices by Region (Matches Mockup with Regional Silhouettes) */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-[#C8A23B]">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B192C] dark:text-white tracking-tight">
                Gold Prices by Region
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
                Quick access to gold prices in major regions around the world.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {/* Region 1: North America */}
            <div 
              onClick={() => handleSelectRegionCard("North America")}
              className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100/90 dark:border-blue-900/40 rounded-2xl p-5 hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800 transition-all relative overflow-hidden group cursor-pointer flex flex-col justify-between"
            >
              <div className="absolute right-2 top-2 text-blue-400/20 dark:text-blue-400/10 pointer-events-none group-hover:scale-105 transition-transform">
                <NorthAmericaMapIcon className="w-24 h-24" />
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">North America</h3>
                <p className="text-xs font-bold text-blue-700 dark:text-blue-400">12 Countries</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">USA, Canada, Mexico, etc.</p>
              </div>

              <div className="relative z-10 mt-6 pt-2 border-t border-blue-100 dark:border-blue-900/30 flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:text-blue-700">
                <span>View Countries</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Region 2: Europe */}
            <div 
              onClick={() => handleSelectRegionCard("Europe")}
              className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100/90 dark:border-emerald-900/40 rounded-2xl p-5 hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-800 transition-all relative overflow-hidden group cursor-pointer flex flex-col justify-between"
            >
              <div className="absolute right-2 top-2 text-emerald-400/20 dark:text-emerald-400/10 pointer-events-none group-hover:scale-105 transition-transform">
                <EuropeMapIcon className="w-24 h-24" />
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">Europe</h3>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">20 Countries</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">UK, Germany, France, Italy, etc.</p>
              </div>

              <div className="relative z-10 mt-6 pt-2 border-t border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400 group-hover:text-emerald-700">
                <span>View Countries</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Region 3: Asia Pacific */}
            <div 
              onClick={() => handleSelectRegionCard("Asia Pacific")}
              className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100/90 dark:border-amber-900/40 rounded-2xl p-5 hover:shadow-md hover:border-amber-300 dark:hover:border-amber-800 transition-all relative overflow-hidden group cursor-pointer flex flex-col justify-between"
            >
              <div className="absolute right-2 top-2 text-amber-400/20 dark:text-amber-400/10 pointer-events-none group-hover:scale-105 transition-transform">
                <AsiaPacificMapIcon className="w-24 h-24" />
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">Asia Pacific</h3>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">18 Countries</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">India, China, Japan, Australia, etc.</p>
              </div>

              <div className="relative z-10 mt-6 pt-2 border-t border-amber-100 dark:border-amber-900/30 flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:text-amber-700">
                <span>View Countries</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Region 4: Middle East */}
            <div 
              onClick={() => handleSelectRegionCard("Middle East")}
              className="bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100/90 dark:border-purple-900/40 rounded-2xl p-5 hover:shadow-md hover:border-purple-300 dark:hover:border-purple-800 transition-all relative overflow-hidden group cursor-pointer flex flex-col justify-between"
            >
              <div className="absolute right-2 top-2 text-purple-400/20 dark:text-purple-400/10 pointer-events-none group-hover:scale-105 transition-transform">
                <MiddleEastMapIcon className="w-24 h-24" />
              </div>

              <div className="relative z-10 space-y-1.5">
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">Middle East</h3>
                <p className="text-xs font-bold text-purple-700 dark:text-purple-400">14 Countries</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">UAE, Saudi Arabia, Kuwait, etc.</p>
              </div>

              <div className="relative z-10 mt-6 pt-2 border-t border-purple-100 dark:border-purple-900/30 flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400 group-hover:text-purple-700">
                <span>View Countries</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Featured Gold Markets (Matches Mockup Design) */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-[#C8A23B]">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B192C] dark:text-white tracking-tight">
                Featured Gold Markets
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
                Check the latest gold prices for some of the world&apos;s top markets.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {[
              { code: "US", name: "United States" },
              { code: "IN", name: "India" },
              { code: "AE", name: "UAE" },
              { code: "AU", name: "Australia" },
            ].map((item) => {
              const pData = getDynamicPriceData(item.code, item.name);
              const targetPath = SUPPORTED_COUNTRY_GEO_MAP[item.code]?.path || `/${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-gold-price`;

              return (
                <a 
                  key={item.code}
                  href={targetPath}
                  onClick={(e) => {
                    e.preventDefault();
                    handleCountryClick(item.code);
                  }}
                  className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/90 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-500 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between no-underline"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 flex items-center justify-center shadow-2xs">
                          <CountryFlag code={item.code} countryName={item.name} className="w-full h-full object-cover scale-125" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-sm text-[#0B192C] dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">
                            {pData.currencyDisplay}
                          </p>
                        </div>
                      </div>

                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-900/60 px-2 py-0.5 rounded-md">
                        ▲ {pData.changePct}
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-baseline justify-between">
                      <div className="flex items-center gap-1.5">
                        <GoldIngotIcon className="w-4 h-4" />
                        <span className="font-mono font-extrabold text-base sm:text-lg text-[#0B192C] dark:text-white">
                          {pData.priceStr}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 font-medium">
                        {pData.unit}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between text-xs font-bold text-[#C8A23B] group-hover:text-amber-600 transition-colors">
                    <span>View Detailed Rates</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* Section 4: 4 Bottom Columns (Matches Mockup Desktop & Mobile) */}
        <section className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-zinc-800 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            
            {/* Column 1: Gold Prices Around the World */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-[#C8A23B]">
                  <Globe className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">
                  Gold Prices Around the World
                </h3>
              </div>

              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Gold is a global asset, and its price varies from country to country due to differences in local currency, taxes, import duties, market demand and economic conditions. At GoldMonitor, we provide real-time gold prices for countries worldwide, helping you stay informed and make better financial decisions.
              </p>

              <button
                onClick={() => onNavigateToScreen("about")}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer group"
              >
                <span>Learn More About Gold Prices</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* Column 2: Popular Links */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Coins className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">
                  Popular Links
                </h3>
              </div>

              <ul className="space-y-2 text-xs font-semibold">
                {[
                  { label: "Gold Price in United States", screen: "usa", path: "/us-gold-price" },
                  { label: "Gold Price in India", screen: "india", path: "/india-gold-price" },
                  { label: "Gold Price in Canada", screen: "canada", path: "/canada-gold-price" },
                  { label: "Gold Price in Saudi Arabia", screen: "saudi_arabia", path: "/saudi-arabia-gold-price" },
                  { label: "Gold Price in Australia", screen: "australia", path: "/australia-gold-price" },
                  { label: "Gold Price History", screen: "history", path: "/gold-price-history/" },
                  { label: "Gold Calculator", screen: "calculator", path: "/calculator" },
                ].map((link, idx) => (
                  <li key={idx}>
                    <a
                      href={link.path}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigateToScreen(link.screen);
                      }}
                      className="w-full flex items-center justify-between py-1 text-slate-700 dark:text-zinc-300 hover:text-[#C8A23B] dark:hover:text-amber-400 transition-colors cursor-pointer text-left group no-underline"
                    >
                      <span className="truncate">{link.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#C8A23B] group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Latest Gold News */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Newspaper className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">
                  Latest Gold News
                </h3>
              </div>

              <div className="space-y-3">
                {newsArticles.length > 0 ? (
                  newsArticles.map((art) => {
                    const targetUrl = `/news/${art.slug || art.id}`;
                    return (
                      <a
                        key={art.id}
                        href={targetUrl}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateToScreen("news", targetUrl);
                        }}
                        className="flex items-start gap-3 group cursor-pointer no-underline block"
                      >
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          className="w-14 h-12 rounded-lg object-cover border border-slate-200 dark:border-zinc-800 shrink-0 group-hover:opacity-90 transition-opacity"
                          loading="lazy"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 line-clamp-2 leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                            {art.title}
                          </h4>
                          <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">
                            {art.date}
                          </p>
                        </div>
                      </a>
                    );
                  })
                ) : (
                  [
                    {
                      title: "Gold Prices Hold Steady as U.S. Inflation Data Supports Rate Cut Hopes",
                      date: "May 12, 2024",
                      img: "https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=300"
                    },
                    {
                      title: "Fed Officials Signal Caution Despite Cooling Inflation Metrics",
                      date: "May 11, 2024",
                      img: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=300"
                    },
                    {
                      title: "Gold Demand Rises in Q1, Global Central Banks Lead Bullion Buying",
                      date: "May 10, 2024",
                      img: "https://images.unsplash.com/photo-1533073526757-2c8ca1df9f8c?auto=format&fit=crop&q=80&w=300"
                    }
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => onNavigateToScreen("news")}
                      className="flex items-start gap-3 group cursor-pointer"
                    >
                      <img
                        src={item.img}
                        alt={item.title}
                        className="w-14 h-12 rounded-lg object-cover border border-slate-200 dark:border-zinc-800 shrink-0 group-hover:opacity-90 transition-opacity"
                        loading="lazy"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 line-clamp-2 leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {item.title}
                        </h4>
                        <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">
                          {item.date}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                onClick={() => onNavigateToScreen("news")}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer group pt-1"
              >
                <span>View All News</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* Column 4: FAQ (Matches Mockup with Interactive Accordions) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-[#C8A23B]">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base text-[#0B192C] dark:text-white">
                  FAQ
                </h3>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
                {[
                  {
                    q: "What is the price of 24K gold in the USA today?",
                    a: "Today's 24K gold price in the USA is updated continuously throughout market hours based on COMEX spot and bullion market pricing."
                  },
                  {
                    q: "How is gold price in the USA determined?",
                    a: "Gold prices are determined by international spot transactions, COMEX futures, the US Dollar Index, interest rates, and global supply and demand."
                  },
                  {
                    q: "Why do gold prices change every day?",
                    a: "Gold prices fluctuate due to inflation expectations, currency rate movements, geopolitical developments, and trading activity across global exchanges."
                  },
                  {
                    q: "Is gold a good investment in the USA?",
                    a: "Gold has historically served as a reliable hedge against inflation and currency depreciation, offering long-term wealth preservation and portfolio balance."
                  },
                  {
                    q: "Where can I buy gold in the USA?",
                    a: "Physical gold can be acquired through certified bullion dealers, the US Mint, online precious metal exchanges, and accredited jewelry retailers."
                  }
                ].map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx} className="py-2.5">
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between text-left font-bold text-slate-800 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer gap-2"
                      >
                        <span className="text-xs leading-snug">{faq.q}</span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed font-normal">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  if (countriesSectionRef.current) {
                    countriesSectionRef.current.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer group pt-1"
              >
                <span>View All FAQs</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

          </div>
        </section>

      </main>

      {/* Shared Footer (Exact match, intact as requested) */}
      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
