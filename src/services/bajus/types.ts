export type GoldKaratKey = "24k" | "22k" | "21k" | "18k" | "sanatan" | "silver";

export interface UnitCalculations {
  pricePerGram: number;
  pricePerVori: number;
  pricePerAna: number;
  pricePerRoti: number;
}

export interface BajusRateItem extends UnitCalculations {
  purityNameBn: string;
  purityNameEn: string;
  changeAmountBdt: number;
  changePercentagePct: number;
  isUp: boolean;
  updateTimeBn: string;
}

export interface BajusDatabaseRecord {
  version: number;
  publishedTimeIso: string;
  detectedTimeIso: string;
  updatedTimeIso: string;
  source: string;
  sourceUrl: string;
  rates: Record<GoldKaratKey, BajusRateItem>;
}

export interface PriceHistoryRecord {
  id: string;
  timestampIso: string;
  dateBn: string;
  slotName: string;
  oldPrices: Record<GoldKaratKey, number>; // price per vori
  newPrices: Record<GoldKaratKey, number>; // price per vori
  differences: Record<GoldKaratKey, number>;
  percentageChanges: Record<GoldKaratKey, number>;
}

export interface SyncLogEntry {
  id: string;
  timestampIso: string;
  level: "INFO" | "SUCCESS" | "WARN" | "ERROR";
  message: string;
  details?: Record<string, any>;
}

export interface BajusSchedulerStatus {
  isAutoSyncEnabled: boolean;
  checkIntervalMinutes: number;
  lastCheckIso: string | null;
  lastSuccessfulUpdateIso: string | null;
  nextScheduledCheckIso: string | null;
  sourceStatus: "ONLINE" | "DEGRADED" | "OFFLINE";
  sourceStatusCode: number;
  consecutiveFailures: number;
}
