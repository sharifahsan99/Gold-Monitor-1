export interface GoldPrice {
  purity: string; // 24K, 22K, 21K, 18K, etc.
  pricePerGram: number;
  changePercent: number;
}

export interface CountryData {
  code: string; // US, BD, IN, PK, SA, etc.
  name: string;
  currency: string;
  symbol: string;
  prices: {
    [key: string]: number; // "24K", "22K", "21K", "18K", "Silver"
  };
  status: "ACTIVE" | "DELAYED" | "SYNCING" | "FAILED";
  trendPercent: number;
  source: string;
  visitors?: number;
  revenue?: number;
}

export interface MetricData {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: string;
}

export interface LogEntry {
  timestamp: string;
  level: "INFO" | "DEBUG" | "WARN" | "ERROR";
  message: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  category: string;
  region: string;
  targetCountry?: string;
  author: string;
  date: string;
  readTime: string;
  imageUrl: string;
  slug?: string;
  imageTitle?: string;
  imageCaption?: string;
  imageAlt?: string;
  imageDescription?: string;
  views: string;
  badge?: string;
}

export interface ScraperJob {
  id: string;
  name: string;
  purpose: string;
  logoUrl: string;
  status: "RUNNING" | "SCHEDULED" | "PAUSED";
  successRate: string;
  countryCode: string;
  threads: number;
  lastCrawl: string;
  nextCrawl: string;
}

export function getFlagEmoji(countryCode: string): string {
  const code = countryCode.toUpperCase();
  const flags: Record<string, string> = {
    US: "🇺🇸",
    BD: "🇧🇩",
    IN: "🇮🇳",
    PK: "🇵🇰",
    SA: "🇸🇦",
  };
  if (flags[code]) return flags[code];
  
  try {
    const codePoints = code
      .split("")
      .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  } catch (e) {
    return "🏳️";
  }
}

