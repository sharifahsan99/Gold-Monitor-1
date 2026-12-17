import { initialCountries } from "../data";
import { getCountryCanonicalPath } from "./sitemapGenerator";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { SUPPORTED_COUNTRY_GEO_MAP, CountryGeoConfig } from "../lib/geoRouter";
import { getStoredArticles, slugifyTitle } from "../lib/cmsStore";
import {
  COUNTRY_SPECIFIC_KEYWORDS,
  GLOBAL_GENERAL_KEYWORDS,
} from "../data/countryKeywords";

export interface SEOProps {
  screenId: string;
  countryCode?: string;
  countryName?: string;
  articleTitle?: string;
  articleDate?: string;
  articleSlug?: string;
  articleDescription?: string;
  articleImage?: string;
  articleAuthor?: string;
  customPath?: string;
  isArticleMissing?: boolean;
  liveRatesMap?: Record<string, any>;
}

const DOMAIN = "https://goldmonitor.org";
const DEFAULT_IMAGE = `${DOMAIN}/gold-monitor-logo.jpg`;

function formatSeoDate(timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || "UTC",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date());
  }
}

function formatSeoRate(val: number, decimals = 2): string {
  const num = Number(val) || 0;
  const d = num >= 1000 ? 0 : decimals;
  return num.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

/**
 * Returns complete SEO metadata, OpenGraph, Twitter Card, and JSON-LD for any route
 */
export function getSEOMetadata(props: SEOProps) {
  const { screenId, countryCode, countryName, articleTitle, articleDate, liveRatesMap } = props;

  const globalDateStr = formatSeoDate("UTC");

  let title = "GoldMonitor | Real-Time Global Gold Prices & Metal Intelligence";
  let description =
    `Updated ${globalDateStr}: Track live 24K, 22K, 21K, and 18K gold rates per gram, tola, vori, and ounce across Bangladesh (BAJUS), India, USA, UAE, Saudi Arabia, and 50+ countries.`;
  let canonicalPath = "/";
  let pageType = "website";
  let imageUrl = DEFAULT_IMAGE;
  let isNoIndex = false;
  let jsonLdSchemas: any[] = [];
  let keywords: string = GLOBAL_GENERAL_KEYWORDS.join(", ");
  let geoRegion: string | undefined;
  let geoPlacename: string | undefined;
  let geoPosition: string | undefined;

  const nowISO = new Date().toISOString();

  // 1. Homepage & General Gold Prices Index
  if (screenId === "prices") {
    title = "GoldMonitor.org | Live 22K 24K Gold Prices Today, BAJUS Rates & Global Bullion";
    description =
      `Updated ${globalDateStr}: Check today's live 24K, 22K, 21K & 18K gold prices across Bangladesh, India, UAE, Saudi Arabia, USA & 50+ countries. Real-time bullion rates, charts & purity calculator.`;
    canonicalPath = "/";
    keywords = [
      ...GLOBAL_GENERAL_KEYWORDS,
      "আজকের সোনার দাম",
      "bajus gold price",
      "india gold rate today",
      "dubai gold rate",
      "saudi gold price",
      "gold price per bhori",
      "gold price per tola",
      "gold price per gram",
      "916 hallmark gold rate",
      "silver rate today",
    ].join(", ");

    // Organization + Person (Author) + WebSite + SearchAction Schema
    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "GoldMonitor",
        "url": DOMAIN,
        "logo": DEFAULT_IMAGE,
        "sameAs": [
          "https://facebook.com/goldmonitor",
          "https://twitter.com/goldmonitor"
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "email": "support@goldmonitor.org",
          "contactType": "Customer Support"
        }
      },
      {
        "@context": "https://schema.org",
        "@type": "Person",
        "name": "Shariful Islam",
        "jobTitle": "Professional Digital Marketer & Content Writer",
        "description": "Shariful Islam is a professional Digital Marketer and Content Writer specializing in gold market trends, bullion pricing, and search engine optimization (SEO).",
        "knowsAbout": [
          "Digital Marketing",
          "Content Writing",
          "Search Engine Optimization (SEO)",
          "Gold Market Analysis",
          "Precious Metals"
        ],
        "worksFor": {
          "@type": "Organization",
          "name": "GoldMonitor"
        },
        "url": DOMAIN
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "GoldMonitor",
        "url": DOMAIN,
        "potentialAction": {
          "@type": "SearchAction",
          "target": `${DOMAIN}/gold-prices?q={search_term_string}`,
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": `${DOMAIN}/`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Gold Prices Today",
            "item": `${DOMAIN}/gold-prices`
          }
        ]
      }
    ];
  }
  // 2. Country Specific Pages
  else if (
    Boolean(countryCode) ||
    Boolean(SUPPORTED_COUNTRY_GEO_MAP[screenId.toUpperCase()]) ||
    Boolean((Object.values(SUPPORTED_COUNTRY_GEO_MAP) as CountryGeoConfig[]).find((c) => c.screenId === screenId)) ||
    [
      "bangladesh",
      "india",
      "usa",
      "uae",
      "saudi_arabia",
      "uk",
      "canada",
      "australia",
      "singapore",
      "malaysia",
      "pakistan",
      "qatar",
      "kuwait",
      "oman",
      "bahrain",
      "japan",
      "afghanistan",
      "turkey",
      "thailand",
      "slovakia",
      "denmark",
    ].includes(screenId)
  ) {
    const screenToCode: Record<string, string> = (Object.values(SUPPORTED_COUNTRY_GEO_MAP) as CountryGeoConfig[]).reduce(
      (acc: Record<string, string>, c: CountryGeoConfig) => {
        acc[c.screenId] = c.code;
        acc[c.code.toLowerCase()] = c.code;
        return acc;
      },
      {
        bangladesh: "BD",
        india: "IN",
        usa: "US",
        uae: "AE",
        saudi_arabia: "SA",
        uk: "GB",
        canada: "CA",
        australia: "AU",
        singapore: "SG",
        malaysia: "MY",
        pakistan: "PK",
        qatar: "QA",
        kuwait: "KW",
        oman: "OM",
        bahrain: "BH",
        japan: "JP",
        afghanistan: "AF",
        turkey: "TR",
        thailand: "TH",
        slovakia: "SK",
        denmark: "DK",
      } as Record<string, string>
    );

    const targetCode = countryCode || screenToCode[screenId] || (screenId.length === 2 ? screenId.toUpperCase() : "BD");
    const seoConfig = COUNTRY_SEO_CONFIGS[targetCode];
    const kwData = COUNTRY_SPECIFIC_KEYWORDS[targetCode];

    // Helper to parse numeric rate
    const parseNum = (val: any, fallback: number): number => {
      if (typeof val === "number" && !isNaN(val)) return val;
      if (!val) return fallback;
      const match = String(val).replace(/,/g, "").match(/[0-9]+(\.[0-9]+)?/);
      if (match && match[0]) {
        const n = parseFloat(match[0]);
        return isNaN(n) ? fallback : n;
      }
      return fallback;
    };

    let cInfo: { name: string; currency: string; rate22k: number; rate24k: number; rate21k: number; rate18k: number; symbol: string; unit: string; timeZone: string };

    const liveEntry = liveRatesMap?.[targetCode] || liveRatesMap?.[targetCode.toUpperCase()];
    const liveRates = liveEntry?.rates;

    if (seoConfig) {
      const p24 = parseNum(liveRates?.["24k"] ?? (seoConfig.rates as any)?.p24k ?? (seoConfig.rates as any)?.["24k"], 75.32);
      const p22 = parseNum(liveRates?.["22k"] ?? (seoConfig.rates as any)?.p22k ?? (seoConfig.rates as any)?.["22k"], (p24 * 22) / 24);
      const p21 = parseNum(liveRates?.["21k"] ?? (seoConfig.rates as any)?.p21k ?? (seoConfig.rates as any)?.["21k"], (p24 * 21) / 24);
      const p18 = parseNum(liveRates?.["18k"] ?? (seoConfig.rates as any)?.p18k ?? (seoConfig.rates as any)?.["18k"], (p24 * 18) / 24);

      cInfo = {
        name: seoConfig.name,
        currency: seoConfig.currencyCode,
        rate24k: p24,
        rate22k: p22,
        rate21k: p21,
        rate18k: p18,
        symbol: seoConfig.currencySymbol,
        unit: targetCode === "PK" ? "tola" : "gram",
        timeZone: seoConfig.timeZone || "UTC",
      };
    } else {
      const geoEntry = SUPPORTED_COUNTRY_GEO_MAP[targetCode];
      const p24 = parseNum(liveRates?.["24k"], 75.32);
      const p22 = parseNum(liveRates?.["22k"], (p24 * 22) / 24);
      const p21 = parseNum(liveRates?.["21k"], (p24 * 21) / 24);
      const p18 = parseNum(liveRates?.["18k"], (p24 * 18) / 24);
      cInfo = {
        name: countryName || liveEntry?.name || geoEntry?.name || "Global",
        currency: liveEntry?.currencyCode || geoEntry?.currency || "USD",
        rate22k: p22,
        rate24k: p24,
        rate21k: p21,
        rate18k: p18,
        symbol: liveEntry?.currencySymbol || geoEntry?.symbol || "$",
        unit: "gram",
        timeZone: "UTC",
      };
    }

    const countryDateStr = formatSeoDate(cInfo.timeZone);
    const cleanSym = (cInfo.symbol || "").trim();

    if (seoConfig) {
      title = seoConfig.title;
      canonicalPath = seoConfig.canonicalUrl.replace("https://goldmonitor.org", "");
    } else {
      canonicalPath = getCountryCanonicalPath(targetCode, cInfo.name);
      title = `Today Gold Price in ${cInfo.name} (24K, 22K, 18K) - Live Rates in ${cInfo.currency} | GoldMonitor`;
    }

    if (targetCode === "BD") {
      const vori22 = Math.round(cInfo.rate22k * 11.6638038).toLocaleString("en-US");
      const gram22 = Math.round(cInfo.rate22k).toLocaleString("en-US");
      description = `Updated ${countryDateStr}: আজকের স্বর্ণের দাম বাংলাদেশে ২২ ক্যারেট প্রতি ভরি ৳${vori22} ও প্রতি গ্রাম ৳${gram22} (BAJUS)। জানুন ২১ ও ১৮ ক্যারেট এবং সনাতন সোনার সর্বশেষ ভরি রেট।`;
    } else {
      description = `Updated ${countryDateStr}: Today gold price in ${cInfo.name} is ${cleanSym} ${formatSeoRate(cInfo.rate24k)} (24K), ${cleanSym} ${formatSeoRate(cInfo.rate22k)} (22K), ${cleanSym} ${formatSeoRate(cInfo.rate21k)} (21K) & ${cleanSym} ${formatSeoRate(cInfo.rate18k)} (18K) per gram in ${cInfo.currency}.`;
    }

    if (kwData) {
      keywords = kwData.metaKeywordsString;
      geoRegion = targetCode;
      geoPlacename = kwData.geoPlacename;
      geoPosition = kwData.geoPosition;
    } else {
      keywords = [
        `gold price in ${cInfo.name} today`,
        `${cInfo.name} gold rate`,
        `24k gold price ${cInfo.name}`,
        `22k gold rate ${cInfo.name}`,
        `18k gold price in ${cInfo.currency}`,
        `gold rate per gram ${cInfo.name}`,
        `today gold rate in ${cInfo.currency}`,
      ].join(", ");
      geoRegion = targetCode;
      geoPlacename = cInfo.name;
    }

    // Dynamic FAQ items built for maximum organic voice and query coverage
    const customFaqs =
      seoConfig?.faqs && seoConfig.faqs.length > 0
        ? seoConfig.faqs.map((f) => ({
            "@type": "Question",
            "name": f.question,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": f.answer,
            },
          }))
        : [];

    const bdVori22 = Math.round(cInfo.rate22k * 11.6638038).toLocaleString("en-US");
    const bdGram22 = Math.round(cInfo.rate22k).toLocaleString("en-US");
    const bdAana22 = Math.round((cInfo.rate22k * 11.6638038) / 16).toLocaleString("en-US");

    const countryFaqs =
      targetCode === "BD"
        ? [
            {
              "@type": "Question",
              "name": "সোনার দাম কত আজকে 2026 বাংলাদেশ? (Gold Price in Bangladesh Today - আজকের সোনার দাম)",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": `বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) এর সর্বশেষ নির্ধারিত রেট অনুযায়ী, বাংলাদেশে ২২ ক্যারেট সোনার দাম (22k gold price in bangladesh) প্রতি গ্রাম ৳ ${bdGram22} এবং প্রতি ভরি (১১.৬৬৪ গ্রাম) ৳ ${bdVori22}। বাজুস নির্ধারিত আজকের সোনার দাম ও লাইভ bajus gold price চার্ট নিয়মিত আপডেট করা হয়।`,
              },
            },
            {
              "@type": "Question",
              "name": "22 ক্যারেট স্বর্ণের দাম কত today 2026 বাংলাদেশ? (22 Carat Gold Price in Bangladesh)",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": `আজকের বাজার দর অনুযায়ী ২২ ক্যারেট স্বর্ণের দাম (22 carat gold price in bangladesh) প্রতি গ্রাম ৳ ${bdGram22}, প্রতি ভরি ৳ ${bdVori22} এবং প্রতি আনা সোনার দাম প্রায় ৳ ${bdAana22}। বাজুস অনুমোদিত ৯১৬ ক্যাডমিয়াম হলমার্কযুক্ত ২২ ক্যারেট স্বর্ণ অলংকার তৈরির জন্য সবচেয়ে জনপ্রিয়।`,
              },
            },
            {
              "@type": "Question",
              "name": "আজকের স্বর্ণের দাম অনুযায়ী স্বর্ণের দাম ভরি ও আনা কীভাবে হিসাব করা হয়?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "বাংলাদেশে প্রচলিত বাজুস নিয়ম অনুসারে: ১ ভরি = ১৬ আনা = ৯৬ রতি = ঠিক ১১.৬৬৪ গ্রাম (11.6638038 grams)। যেকোনো ক্যারেটের আজকের স্বর্ণের দাম প্রতি গ্রামকে ১১.৬৬৪ দিয়ে গুণ করলে আপনি স্বর্ণের দাম ভরি পেয়ে যাবেন এবং ভরিকে ১৬ দিয়ে ভাগ করলে প্রতি আনা সোনার দাম হিসাব করা যায়।",
              },
            },
            {
              "@type": "Question",
              "name": "বাজুস (BAJUS Gold Price) স্বর্ণের দাম কীভাবে নির্ধারণ করে এবং কেনার সময় কত ভ্যাট ও মজুরি লাগে?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) আন্তর্জাতিক বুলিয়ন মার্কেট স্পট প্রাইস, ডলারের বিনিময় হার ও স্থানীয় বুলিয়ন মার্কেটের ওপর ভিত্তি করে বাজুস গোল্ড প্রাইস (bajus gold price) নির্ধারণ করে। স্বর্ণের গহনা ক্রয়ে সরকার নির্ধারিত ফিক্সড ভ্যাট এবং জুয়েলার্স ভেদে প্রতি গ্রামে ৩০০ থেকে ৫০০ টাকা কারিগর মজুরি যোগ হয়।",
              },
            },
          ]
        : targetCode === "IN"
        ? [
            {
              "@type": "Question",
              "name": "What is today's 22K (916 Hallmark) gold rate in India per gram?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": `Today's 22K (916 Hallmark) gold rate in India is ₹ ${cInfo.rate22k.toLocaleString()} per gram (₹ ${(cInfo.rate22k * 10).toLocaleString()} per 10 grams), updated real-time with IBJA benchmark and MCX spot prices.`,
              },
            },
            {
              "@type": "Question",
              "name": "What is the price of 24 Karat pure gold in India today?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": `Today's 24 Karat 999 pure gold price in India is ₹ ${cInfo.rate24k.toLocaleString()} per gram (₹ ${(cInfo.rate24k * 10).toLocaleString()} per 10 grams).`,
              },
            },
            {
              "@type": "Question",
              "name": "How many grams are in 1 Sovereign (Pavan) or 1 Tola of gold?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "1 Gold Sovereign (Pavan) equals 8 grams, while 1 Tola equals exactly 11.664 grams in India.",
              },
            },
            {
              "@type": "Question",
              "name": "What taxes apply when buying gold in India?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Purchasing gold jewelry in India attracts 3% Goods and Services Tax (GST) on value plus making charges.",
              },
            },
          ]
        : customFaqs.length > 0
        ? customFaqs
        : [
            {
              "@type": "Question",
              "name": `What is today's 22K gold rate in ${cInfo.name}?`,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": `Today's 22K gold rate in ${cInfo.name} is ${cleanSym} ${formatSeoRate(cInfo.rate22k)} per gram, updated real-time on GoldMonitor based on official bullion market quotes and spot exchange benchmarks.`,
              },
            },
            {
              "@type": "Question",
              "name": `What is today's 24K pure gold price in ${cInfo.name}?`,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": `Today's 24K pure gold price in ${cInfo.name} is ${cleanSym} ${formatSeoRate(cInfo.rate24k)} per gram (${cleanSym} ${(cInfo.rate24k * 31.1035).toFixed(2)} per troy ounce).`,
              },
            },
            {
              "@type": "Question",
              "name": `How is 24K gold purity calculated against 22K in ${cInfo.name}?`,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "24K gold is 99.9% pure gold, whereas 22K gold contains 91.67% pure gold mixed with alloys for durability. 22K price is calculated as (24K price * 22 / 24).",
              },
            },
            {
              "@type": "Question",
              "name": "How many grams equal 1 Tola, Vori, or Troy Ounce?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "1 Tola (or Vori) equals 11.6638 grams, and 1 Troy Ounce equals exactly 31.1034768 grams.",
              },
            },
          ];

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": title,
        "description": description,
        "url": `${DOMAIN}${canonicalPath}`,
        "dateModified": nowISO,
        "inLanguage": targetCode === "BD" ? "bn" : "en",
        "isPartOf": {
          "@type": "WebSite",
          "name": "GoldMonitor",
          "url": DOMAIN,
        },
        "publisher": {
          "@type": "Organization",
          "name": "GoldMonitor",
          "url": DOMAIN,
          "logo": {
            "@type": "ImageObject",
            "url": DEFAULT_IMAGE,
          },
        },
        "about": {
          "@type": "Thing",
          "name": `${cInfo.name} Gold Rates & Market Benchmark`,
          "description": `Real-time gold bullion and jewelry price benchmark quotes in ${cInfo.name} denominated in ${cInfo.currency}.`,
        },
        "mainEntity": {
          "@type": "Dataset",
          "name": `Today's Gold Rates in ${cInfo.name} (${cInfo.currency})`,
          "dateModified": nowISO,
          "temporalCoverage": nowISO.split("T")[0],
          "description": targetCode === "BD"
            ? `Daily benchmark gold rates including 22K, 21K, 18K, and Traditional gold prices per vori and gram in ${cInfo.name}.`
            : `Daily benchmark gold rates including 24K, 22K, 21K, and 18K gold prices per gram, tola, and ounce in ${cInfo.name}.`,
          "license": "https://creativecommons.org/licenses/by/4.0/",
          "creator": {
            "@type": "Organization",
            "name": "GoldMonitor",
            "url": DOMAIN,
          },
          "spatialCoverage": {
            "@type": "Place",
            "name": cInfo.name,
          },
          "variableMeasured": targetCode === "BD"
            ? [
                "22K Jewelry Gold Rate",
                "21K Standard Gold Rate",
                "18K Gold Rate",
                "Traditional Gold Rate",
              ]
            : [
                "24K Pure Gold Rate",
                "22K Jewelry Gold Rate",
                "21K Standard Gold Rate",
                "18K Gold Rate",
              ],
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": countryFaqs,
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Countries", "item": `${DOMAIN}/countries` },
          { "@type": "ListItem", "position": 3, "name": cInfo.name, "item": `${DOMAIN}${canonicalPath}` },
        ],
      },
    ];
  }
  // 3. Gold Calculator
  else if (screenId === "calculator") {
    title = "Gold Price & Weight Calculator | Gram, Tola, Vori, Carat Conversion";
    description = "Instant interactive gold value calculator. Convert 24K, 22K, 21K, 18K gold weights between grams, tola, vori, ounces, and kilograms in any currency.";
    canonicalPath = "/calculator";
    pageType = "software";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "Gold Monitor Weight & Value Calculator",
        "url": `${DOMAIN}/calculator`,
        "applicationCategory": "FinanceApplication",
        "operatingSystem": "All",
        "browserRequirements": "Requires JavaScript. Requires HTML5.",
        "isAccessibleForFree": true
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How do I calculate gold value for different purities?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "To calculate purity value, multiply 24K base rate per gram by the purity ratio: 22K = 22/24 (91.67%), 21K = 21/24 (87.5%), 18K = 18/24 (75%)."
            }
          },
          {
            "@type": "Question",
            "name": "How many grams are in 1 Troy Ounce of Gold?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "1 Troy Ounce equals exactly 31.1034768 grams."
            }
          }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Gold Calculator", "item": `${DOMAIN}/calculator` }
        ]
      }
    ];
  }
  // 3b. Gold Price History
  else if (screenId === "history") {
    title = "Gold Price History (30-Day Rate Tables & Live Price Charts) | GoldMonitor";
    description = "Track historical gold price trends, 30-day rate tables, and interactive live charts for 24K, 22K, 21K, and 18K gold across global markets including USA, UAE, Bangladesh, India, and Saudi Arabia.";
    canonicalPath = "/gold-price-history/";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": title,
        "description": description,
        "url": `${DOMAIN}/gold-price-history/`,
        "publisher": {
          "@type": "Organization",
          "name": "GoldMonitor",
          "logo": {
            "@type": "ImageObject",
            "url": DEFAULT_IMAGE
          }
        }
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Gold Price History", "item": `${DOMAIN}/gold-price-history/` }
        ]
      }
    ];
  }
  // 4. Market News
  else if (screenId === "news") {
    const resolvedNewsPath =
      props.customPath && props.customPath.startsWith("/news/")
        ? props.customPath
        : props.articleSlug
        ? `/news/${props.articleSlug}`
        : articleTitle
        ? `/news/${encodeURIComponent(articleTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))}`
        : "/news";

    if (props.isArticleMissing) {
      title = "Article Not Found | GoldMonitor News";
      description = "The requested gold market news article could not be found. Browse the latest global bullion updates on GoldMonitor News.";
      canonicalPath = resolvedNewsPath;
      isNoIndex = true;
      jsonLdSchemas = [];
    } else {
      const isSpecificArticle = resolvedNewsPath !== "/news" || Boolean(articleTitle);
      title = articleTitle ? `${articleTitle} | GoldMonitor News` : "Gold Market News & Bullion Intelligence | GoldMonitor";
      description = props.articleDescription || "Stay updated with global central bank gold reserves, BAJUS press releases, Federal Reserve rate decisions, and daily gold market analysis.";
      canonicalPath = resolvedNewsPath;
      pageType = isSpecificArticle ? "article" : "website";
      const resolvedImage = props.articleImage
        ? props.articleImage.startsWith("/")
          ? `${DOMAIN}${props.articleImage}`
          : props.articleImage
        : DEFAULT_IMAGE;
      imageUrl = resolvedImage;

      let isoPubDate = nowISO;
      if (articleDate) {
        const parsedDate = new Date(articleDate);
        if (!isNaN(parsedDate.getTime())) {
          isoPubDate = parsedDate.toISOString();
        }
      }

      jsonLdSchemas = [
        {
          "@context": "https://schema.org",
          "@type": isSpecificArticle ? "NewsArticle" : "WebPage",
          "headline": articleTitle || "Gold Market News & Global Bullion Analysis",
          "image": [resolvedImage],
          "datePublished": isoPubDate,
          "dateModified": isoPubDate,
          "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": `${DOMAIN}${canonicalPath}`
          },
          "author": [
            {
              "@type": "Person",
              "name": props.articleAuthor || "Shariful Islam",
              "jobTitle": "Professional Digital Marketer & Content Writer",
              "description": "Shariful Islam is a professional Digital Marketer and Content Writer specializing in gold market analysis, bullion pricing, and financial SEO.",
              "url": DOMAIN,
              "knowsAbout": ["Digital Marketing", "Content Writing", "Search Engine Optimization (SEO)", "Gold Market Analysis"]
            }
          ],
          "publisher": {
            "@type": "Organization",
            "name": "GoldMonitor",
            "logo": {
              "@type": "ImageObject",
              "url": DEFAULT_IMAGE
            }
          },
          "description": description
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": isSpecificArticle
            ? [
                { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
                { "@type": "ListItem", "position": 2, "name": "Gold News", "item": `${DOMAIN}/news` },
                { "@type": "ListItem", "position": 3, "name": articleTitle || "Article", "item": `${DOMAIN}${canonicalPath}` }
              ]
            : [
                { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
                { "@type": "ListItem", "position": 2, "name": "Gold News", "item": `${DOMAIN}/news` }
              ]
        }
      ];
    }
  }
  // 5. All Countries Index Page
  else if (screenId === "countries") {
    title = "All Countries Gold Rates Directory | GoldMonitor";
    description = "Compare 24K, 22K, 21K, and 18K gold rates across 20+ countries including Bangladesh, India, USA, Gulf nations, UK, Canada, Australia, and Asia.";
    canonicalPath = "/countries";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Countries", "item": `${DOMAIN}/countries` }
        ]
      }
    ];
  }
  // 6. About Us Page
  else if (screenId === "about") {
    title = "About Us - Gold Monitor | Global Precious Metals Intelligence & Benchmark Rates";
    description = "Learn about Gold Monitor, the leading independent precious metals intelligence portal providing live 24K, 22K, 21K, and 18K gold prices across 20+ countries, BAJUS rates, and IBJA updates.";
    canonicalPath = "/about/";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "About Us", "item": `${DOMAIN}/about/` }
        ]
      }
    ];
  }
  // 6.1 Contact Us Page
  else if (screenId === "contact") {
    title = "Contact Us - Gold Monitor | Support, Press & Market Feedback Desk";
    description = "Contact Gold Monitor editorial and pricing support team. Inquire about live gold prices, API integration, data discrepancies, or press partnerships.";
    canonicalPath = "/contact-us";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Contact Us", "item": `${DOMAIN}/contact-us` }
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        "name": "Contact Gold Monitor",
        "url": `${DOMAIN}/contact-us`,
        "description": "Customer support and editorial contact desk for Gold Monitor.",
        "mainEntity": {
          "@type": "Organization",
          "name": "GoldMonitor",
          "url": DOMAIN,
          "email": "support@goldmonitor.org"
        }
      }
    ];
  }
  // 7. Privacy Policy Page
  else if (screenId === "privacy") {
    title = "Privacy Policy - Gold Monitor | Data Security & Transparency";
    description = "Official Privacy Policy for Gold Monitor (goldmonitor.org). Learn about our commitment to user data privacy, Google AdSense compliance, cookies, and security. Contact info@goldmonitor.org.";
    canonicalPath = "/privacy";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Privacy Policy", "item": `${DOMAIN}/privacy` }
        ]
      }
    ];
  }
  // 8. Terms and Conditions Page
  else if (screenId === "terms_and_conditions" || screenId === "terms") {
    title = "Terms and Conditions - Gold Monitor | Terms of Use & Financial Disclaimer";
    description = "Official Terms and Conditions for using Gold Monitor (goldmonitor.org). Read our precious metal price disclaimer, acceptable use policy, and legal guidelines.";
    canonicalPath = "/terms-and-conditions";

    jsonLdSchemas = [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${DOMAIN}/` },
          { "@type": "ListItem", "position": 2, "name": "Terms and Conditions", "item": `${DOMAIN}/terms-and-conditions` }
        ]
      }
    ];
  }
  // 6. 404 Error Page (NoIndex)
  else if (screenId === "404" || screenId === "not_found") {
    title = "404 - Page Not Found | GoldMonitor";
    description = "The requested page or gold rate link could not be found. Explore live 24K & 22K gold prices for Bangladesh, India, USA, UAE, Saudi Arabia, or calculate gold prices.";
    canonicalPath = "/404";
    isNoIndex = true;
  }
  // 7. Admin / Internal Screens (NoIndex)
  else if (["login", "dashboard", "analytics", "mobile", "automation", "price_manager", "manual_price"].includes(screenId)) {
    title = "GoldMonitor Admin Suite";
    description = "Internal administration, live rate configuration, and price management panel.";
    canonicalPath = `/${screenId}`;
    isNoIndex = true;
  }

  const fullCanonicalUrl = `${DOMAIN}${canonicalPath}`;

  return {
    title,
    description,
    keywords,
    geoRegion,
    geoPlacename,
    geoPosition,
    canonicalUrl: fullCanonicalUrl,
    pageType,
    imageUrl,
    isNoIndex,
    jsonLdSchemas,
  };
}

/**
 * Parses any incoming URL path (from server request or client router) and returns targeted SEO metadata
 */
export function getSEOMetadataByPath(
  rawPath: string,
  newsArticles: any[] = [],
  liveRatesMap?: Record<string, any>
) {
  const path = (rawPath || "/").toLowerCase().trim().split("?")[0].split("#")[0];
  const cleanPath = path.length > 1 ? path.replace(/\/+$/, "") : path || "/";

  // 1. Homepage & General Gold Prices Index
  if (cleanPath === "" || cleanPath === "/" || cleanPath === "/gold-prices" || cleanPath === "/index.html") {
    return getSEOMetadata({ screenId: "prices", liveRatesMap });
  }

  // 2. Calculator
  if (cleanPath === "/calculator" || cleanPath === "/gold-calculator" || cleanPath.includes("calculator")) {
    return getSEOMetadata({ screenId: "calculator", liveRatesMap });
  }

  // 2b. Gold Price History
  if (cleanPath === "/gold-price-history" || cleanPath === "/history") {
    return getSEOMetadata({ screenId: "history", liveRatesMap });
  }

  // 3. Countries Directory
  if (cleanPath === "/countries" || path.includes("/countries/")) {
    return getSEOMetadata({ screenId: "countries", liveRatesMap });
  }

  // Static Legal & Info Pages
  if (cleanPath === "/about") {
    return getSEOMetadata({ screenId: "about", liveRatesMap });
  }
  if (cleanPath === "/contact" || cleanPath === "/contact-us") {
    return getSEOMetadata({ screenId: "contact", liveRatesMap });
  }
  if (cleanPath === "/privacy") {
    return getSEOMetadata({ screenId: "privacy", liveRatesMap });
  }
  if (
    cleanPath === "/terms-and-conditions" ||
    cleanPath === "/terms" ||
    cleanPath === "/terms-of-service"
  ) {
    return getSEOMetadata({ screenId: "terms_and_conditions", liveRatesMap });
  }

  // 4. News List or News Article
  if (cleanPath === "/gold-news") {
    return getSEOMetadata({ screenId: "news", liveRatesMap });
  }
  if (cleanPath === "/news" || cleanPath.startsWith("/news/")) {
    const parts = cleanPath.split("/").filter(Boolean);
    if (parts.length > 1) {
      const rawSlug = decodeURIComponent(parts.slice(1).join("/")).trim();
      const targetSlug = rawSlug.toLowerCase();
      const targetNormalized = slugifyTitle(rawSlug);
      let combinedArticles: any[] = [];
      try {
        const stored = getStoredArticles().filter((a) => !a.status || a.status === "published");
        const serverPublished = (newsArticles || []).filter((a) => !a.status || a.status === "published");
        combinedArticles = [...serverPublished, ...stored];
      } catch {
        combinedArticles = [...(newsArticles || [])];
      }

      const article = combinedArticles.find((a) => {
        if (!a) return false;
        const s1 = (a.seo?.slug || "").toLowerCase().trim();
        const s2 = (a.slug || "").toLowerCase().trim();
        const s3 = (a.id || "").toLowerCase().trim();
        const s4 = slugifyTitle(a.title || "");
        return (
          s1 === targetSlug ||
          s2 === targetSlug ||
          s3 === targetSlug ||
          s4 === targetSlug ||
          (targetNormalized && (slugifyTitle(s1) === targetNormalized || slugifyTitle(s2) === targetNormalized || s4 === targetNormalized))
        );
      });

      if (article) {
        const matchedSlug = article.seo?.slug || article.slug || slugifyTitle(article.title || "") || rawSlug;
        return getSEOMetadata({
          screenId: "news",
          articleTitle: article.seo?.seoTitle || article.title,
          articleDate: article.updatedAt || article.date,
          articleSlug: matchedSlug,
          articleDescription: article.seo?.metaDescription || article.excerpt,
          articleImage: article.imageUrl,
          articleAuthor: article.author,
          customPath: `/news/${matchedSlug}`,
          isArticleMissing: article.seo?.indexContent === false,
          liveRatesMap,
        });
      }

      // Slug not found among active articles -> mark missing (noindex) so it never duplicates /news
      return getSEOMetadata({
        screenId: "news",
        articleSlug: rawSlug,
        customPath: `/news/${rawSlug}`,
        isArticleMissing: true,
        liveRatesMap,
      });
    }
    return getSEOMetadata({ screenId: "news", liveRatesMap });
  }

  // 5. Country Specific Pages — Exact Path & Alias Matching across ALL supported countries (avoids substring collisions like cyprUS/us-gold or UKraine/uk)
  const allGeoCountries = Object.values(SUPPORTED_COUNTRY_GEO_MAP) as CountryGeoConfig[];
  const exactCountryMatch = allGeoCountries.find((c) => {
    const cPath = c.path.toLowerCase().replace(/\/+$/, "");
    const cScreenSlug = c.screenId.toLowerCase().replace(/_/g, "-");
    const cNameSlug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const cCode = c.code.toLowerCase();
    return (
      cleanPath === cPath ||
      cleanPath === `/${cScreenSlug}` ||
      cleanPath === `/${cScreenSlug}-gold-price` ||
      cleanPath === `/${cNameSlug}-gold-price` ||
      cleanPath === `/gold-price-${cNameSlug}` ||
      cleanPath === `/gold-price-in-${cNameSlug}` ||
      cleanPath === `/${cCode}-gold-price` ||
      cleanPath === `/gold-price-${cCode}`
    );
  });

  if (exactCountryMatch) {
    return getSEOMetadata({
      screenId: exactCountryMatch.screenId,
      countryCode: exactCountryMatch.code,
      countryName: exactCountryMatch.name,
      liveRatesMap,
    });
  }

  // Safe word-boundary fallback for legacy aliases (never matches inside another country's name)
  if (/(^|[/-])(bangladesh|bajus|bd-gold)([/-]|$)/.test(cleanPath)) {
    return getSEOMetadata({ screenId: "bangladesh", countryCode: "BD", countryName: "Bangladesh", liveRatesMap });
  }
  if (/(^|[/-])(india|in-gold)([/-]|$)/.test(cleanPath)) {
    return getSEOMetadata({ screenId: "india", countryCode: "IN", countryName: "India", liveRatesMap });
  }
  if (cleanPath === "/us" || /(^|[/-])(us-gold|usa|united-states)([/-]|$)/.test(cleanPath)) {
    return getSEOMetadata({ screenId: "usa", countryCode: "US", countryName: "United States", liveRatesMap });
  }
  if (/(^|[/-])(uae|dubai|emirates)([/-]|$)/.test(cleanPath)) {
    return getSEOMetadata({ screenId: "uae", countryCode: "AE", countryName: "UAE", liveRatesMap });
  }
  if (/(^|[/-])(saudi|saudi-arabia)([/-]|$)/.test(cleanPath)) {
    return getSEOMetadata({ screenId: "saudi_arabia", countryCode: "SA", countryName: "Saudi Arabia", liveRatesMap });
  }
  if (/(^|[/-])(united-kingdom|uk-gold|uk)([/-]|$)/.test(cleanPath)) {
    return getSEOMetadata({ screenId: "uk", countryCode: "GB", countryName: "United Kingdom", liveRatesMap });
  }

  // 6. Admin / Internal Routes
  if (["login", "dashboard", "analytics", "mobile", "automation", "price-manager", "manual-price"].some((a) => cleanPath === `/${a}` || cleanPath.startsWith(`/${a}/`))) {
    return getSEOMetadata({ screenId: "dashboard", liveRatesMap });
  }

  // Default fallback
  return getSEOMetadata({ screenId: "404", liveRatesMap });
}

