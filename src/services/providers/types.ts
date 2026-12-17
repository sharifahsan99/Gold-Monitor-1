export type KaratType = "24k" | "22k" | "21k" | "18k" | "sanatan" | "14k" | "10k" | "silver";

export interface UnitCalculations {
  pricePerGram: number;
  pricePerVori: number;      // 1 Vori = 11.664g
  pricePerAna: number;       // 1 Ana = 1/16 Vori (0.729g)
  pricePerRoti: number;      // 1 Roti = 1/6 Ana (0.1215g)
  pricePerOunce: number;     // 1 Ounce = 31.1035g
  pricePerTola: number;      // 1 Tola = 11.6638g
}

export interface NormalizedGoldRate extends UnitCalculations {
  karat: KaratType;
  purityNameLocal: string;
  purityNameEn: string;
  currency: string;
  changeAmount: number;
  changePercentage: number;
  isUp: boolean;
  updateTimeFormatted: string;
}

export interface CountryGoldData {
  countryCode: string;       // e.g. "BD", "US", "IN", "PK", "SA"
  countryNameBn: string;
  countryNameEn: string;
  currency: string;
  currencySymbol: string;
  flagUrl: string;
  sourceName: string;
  sourceUrl: string;
  publishedTimeIso: string;
  detectedTimeIso: string;
  lastCheckedIso: string;
  version: number;
  rates: Record<KaratType, NormalizedGoldRate>;
}

export interface ProviderFetchResult {
  success: boolean;
  countryCode: string;
  rates?: Record<KaratType, number>; // Raw map of karat to price PER GRAM in local currency
  sourceName: string;
  sourceUrl: string;
  publishedTimeIso?: string;
  statusCode: number;
  errorMessage?: string;
}

export interface IGoldPriceProvider {
  readonly countryCode: string;
  readonly countryNameEn: string;
  readonly countryNameBn: string;
  readonly currency: string;
  readonly currencySymbol: string;
  readonly sourceName: string;
  readonly sourceUrl: string;

  fetchLatestRates(): Promise<ProviderFetchResult>;
}

export interface GlobalPriceHistoryRecord {
  id: string;
  countryCode: string;
  timestampIso: string;
  dateFormatted: string;
  version: number;
  oldPricesPerGram: Record<KaratType, number>;
  newPricesPerGram: Record<KaratType, number>;
  differencesPerGram: Record<KaratType, number>;
  percentageChanges: Record<KaratType, number>;
}

export interface GlobalSyncLog {
  id: string;
  countryCode: string;
  timestampIso: string;
  level: "INFO" | "SUCCESS" | "WARN" | "ERROR";
  message: string;
  details?: Record<string, any>;
}

export interface CountryProviderStatus {
  countryCode: string;
  countryNameEn: string;
  sourceName: string;
  sourceStatus: "ONLINE" | "DEGRADED" | "OFFLINE";
  statusCode: number;
  lastCheckIso: string | null;
  lastSuccessIso: string | null;
  consecutiveFailures: number;
  errorMessage?: string;
}
