export type KaratType = "24k" | "22k" | "21k" | "18k" | "14k" | "10k" | "sanatan" | "silver";

export type CountryCode = "BD" | "US" | "IN" | "PK" | "SA" | string;

export interface RawPriceData {
  currency: string;
  unit: "gram" | "ounce" | "tola" | "vhori" | "kg";
  prices: Partial<Record<KaratType, number>>;
  timestampIso?: string;
  rawSourceUrl?: string;
}

export interface GoldPriceResult {
  success: boolean;
  countryCode: CountryCode;
  countryName: string;
  sourceName: string;
  sourceUrl: string;
  rawData?: RawPriceData;
  statusCode?: number;
  errorMessage?: string;
  fetchedAtIso: string;
}

export interface ConvertedUnitPrices {
  pricePerGram: number;
  pricePerVhori?: number; // 1 Vhori = 11.664 grams
  pricePerAna?: number;   // 1 Ana = 1/16 Vhori
  pricePerRoti?: number;  // 1 Roti = 1/6 Ana
  pricePerOunce?: number; // 1 Oz = 31.1034768 grams
  pricePerTola?: number;  // 1 Tola = 11.6638 grams
}

export interface NormalizedGoldPrice {
  countryCode: CountryCode;
  currency: string;
  sourceName: string;
  sourceUrl: string;
  rates: Record<KaratType, ConvertedUnitPrices>;
  publishedTimeIso: string;
  detectedTimeIso: string;
  updatedTimeIso: string;
  version: number;
}

export interface ProviderStatus {
  countryCode: CountryCode;
  providerName: string;
  sourceUrl: string;
  status: "ONLINE" | "DEGRADED" | "OFFLINE" | "PAUSED";
  lastCheckedIso: string | null;
  lastSuccessfulUpdateIso: string | null;
  nextScheduledCheckIso: string | null;
  consecutiveFailures: number;
  lastErrorMessage?: string;
}

export interface PriceDifferenceRecord {
  countryCode: CountryCode;
  karat: KaratType;
  oldPricePerGram: number;
  newPricePerGram: number;
  difference: number;
  percentageChange: number;
  currency: string;
  timestampIso: string;
}

export interface SyncResult {
  jobId: string;
  startedAtIso: string;
  completedAtIso: string;
  totalProviders: number;
  successfulProviders: number;
  failedProviders: number;
  updatedCountries: CountryCode[];
  unchangedCountries: CountryCode[];
  errors: Array<{ countryCode: CountryCode; error: string }>;
}

export interface AutomationConfig {
  cronIntervalMinutes: number;
  maxRetryAttempts: number;
  retryDelaysMs: number[];
  httpTimeoutMs: number;
  cacheTtlSeconds: number;
  autoUpdateEnabled: boolean;
  notificationWebhookUrl?: string;
}

export interface JobItem {
  id: string;
  type: "SYNC_ALL" | "SYNC_COUNTRY";
  targetCountryCode?: CountryCode;
  scheduledTimeIso: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  retryCount: number;
}
