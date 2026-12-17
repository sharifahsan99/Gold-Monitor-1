import { CountryCode, KaratType, ConvertedUnitPrices, NormalizedGoldPrice } from "../types";

export interface CurrentPriceRow {
  id: string;
  countryCode: CountryCode;
  currency: string;
  karat: KaratType;
  pricePerGram: number;
  pricePerVhori?: number;
  pricePerAna?: number;
  pricePerRoti?: number;
  pricePerOunce?: number;
  pricePerTola?: number;
  pricePerTenGram?: number;
  sourceName: string;
  sourceUrl: string;
  updatedAtIso: string;
  version: number;
}

export interface PriceHistoryRow {
  id: string;
  countryCode: CountryCode;
  currency: string;
  karat: KaratType;
  oldPricePerGram: number;
  newPricePerGram: number;
  oldPricePerVhori?: number;
  newPricePerVhori?: number;
  oldPricePerAna?: number;
  newPricePerAna?: number;
  oldPricePerRoti?: number;
  newPricePerRoti?: number;
  differenceAmount: number;
  percentageChange: number;
  updatedAtIso: string;
  source: string;
}

export interface CountryRecord {
  code: CountryCode;
  name: string;
  currency: string;
  lastUpdatedIso: string;
  isSupported: boolean;
}

export interface GoldTypeRecord {
  karat: KaratType;
  purityPercentage: number;
  displayName: string;
}

export interface GoldPriceUpdatedEventPayload {
  eventId: string;
  countryCode: CountryCode;
  currency: string;
  sourceName: string;
  updatedKaratsCount: number;
  updatedAtIso: string;
  diffs: Array<{
    karat: KaratType;
    oldPricePerGram: number;
    newPricePerGram: number;
    differenceAmount: number;
    percentageChange: number;
  }>;
}

export interface SyncEngineResult {
  status: "SUCCESS" | "NO_CHANGES" | "VALIDATION_FAILED" | "TRANSACTION_FAILED";
  countryCode: CountryCode;
  updatedRowsCount: number;
  insertedHistoryCount: number;
  executionTimeMs: number;
  message: string;
  updatedAtIso?: string;
  error?: string;
}

export interface DatabaseTransaction {
  id: string;
  isActive: boolean;
  committed: boolean;
  rolledBack: boolean;
  commit(): Promise<void>;
  rollback(reason?: string): Promise<void>;
}
