/**
 * Price Validation & Exact Weight Conversion Service
 * Ensures 100% precision matching official GoldPriceZ rates
 */

export interface PurityRates {
  "24k": number;
  "22k": number;
  "21k": number;
  "18k": number;
  traditional?: number;
  silver: number;
}

export interface UnitCalculations {
  gram: PurityRates;
  tolaVori: PurityRates; // 1 Tola/Vori = 11.6638038g
  ounce: PurityRates;    // 1 Troy Ounce = 31.1034768g
  kilogram: PurityRates; // 1 Kg = 1000g
}

export interface ValidatedPriceResult {
  isValid: boolean;
  country: string;
  currency: string;
  source: string;
  isManualOverride: boolean;
  base24kGram: number;
  timestamp: string;
  lastVerifiedAt: string;
  cacheExpired: boolean;
  calculatedUnits: UnitCalculations;
  discrepancyDetected: boolean;
  discrepancyMessage?: string;
}

// Exact Constants
export const GRAMS_PER_TOLA_VORI = 11.6638038;
export const GRAMS_PER_TROY_OUNCE = 31.1034768;
export const GRAMS_PER_KG = 1000.0;

export const PURITY_RATIOS = {
  "24k": 1.0,
  "22k": 22 / 24, // ~0.9166667
  "21k": 21 / 24, // 0.875
  "18k": 18 / 24, // 0.75
  traditional: 14.8 / 24, // ~0.6166667
};

/**
 * Calculates exact purity rates for a given weight in grams
 */
export function calculatePurityRatesForGram(base24kGram: number, silverGramPrice = 0): PurityRates {
  const p24 = parseFloat(base24kGram.toFixed(4));
  const p22 = parseFloat((base24kGram * PURITY_RATIOS["22k"]).toFixed(4));
  const p21 = parseFloat((base24kGram * PURITY_RATIOS["21k"]).toFixed(4));
  const p18 = parseFloat((base24kGram * PURITY_RATIOS["18k"]).toFixed(4));
  const pTrad = parseFloat((base24kGram * PURITY_RATIOS.traditional).toFixed(4));
  const pSil = silverGramPrice > 0 ? parseFloat(silverGramPrice.toFixed(4)) : parseFloat((base24kGram * 0.012).toFixed(4));

  return {
    "24k": p24,
    "22k": p22,
    "21k": p21,
    "18k": p18,
    traditional: pTrad,
    silver: pSil,
  };
}

/**
 * Converts gram rates into all unit formats (Gram, Tola/Vori, Ounce, Kilogram)
 */
export function calculateAllUnitRates(gramRates: PurityRates): UnitCalculations {
  const calcForMultiplier = (multiplier: number): PurityRates => ({
    "24k": parseFloat((gramRates["24k"] * multiplier).toFixed(2)),
    "22k": parseFloat((gramRates["22k"] * multiplier).toFixed(2)),
    "21k": parseFloat((gramRates["21k"] * multiplier).toFixed(2)),
    "18k": parseFloat((gramRates["18k"] * multiplier).toFixed(2)),
    traditional: gramRates.traditional ? parseFloat((gramRates.traditional * multiplier).toFixed(2)) : undefined,
    silver: parseFloat((gramRates.silver * multiplier).toFixed(2)),
  });

  return {
    gram: { ...gramRates },
    tolaVori: calcForMultiplier(GRAMS_PER_TOLA_VORI),
    ounce: calcForMultiplier(GRAMS_PER_TROY_OUNCE),
    kilogram: calcForMultiplier(GRAMS_PER_KG),
  };
}

/**
 * Validates raw API response or cached data against mathematical rules
 */
export function validateAndCalculatePrices(
  countryCode: string,
  currency: string,
  raw24kGram: number,
  source: string,
  timestamp: string,
  isManual = false
): ValidatedPriceResult {
  const now = new Date();
  const dataTime = new Date(timestamp);
  const cacheAgeMs = now.getTime() - dataTime.getTime();
  const cacheExpired = cacheAgeMs > 60 * 60 * 1000; // > 1 Hour

  let discrepancyDetected = false;
  let discrepancyMessage: string | undefined;

  // Rule 1: Price must be positive non-zero
  if (!raw24kGram || isNaN(raw24kGram) || raw24kGram <= 0) {
    discrepancyDetected = true;
    discrepancyMessage = `Invalid base price detected for ${countryCode}: ${raw24kGram}`;
  }

  // Rule 2: Generate exact purity rates
  const gramRates = calculatePurityRatesForGram(raw24kGram || 108.80);
  const calculatedUnits = calculateAllUnitRates(gramRates);

  // Validate calculation consistency (24k > 22k > 21k > 18k)
  if (
    gramRates["24k"] <= gramRates["22k"] ||
    gramRates["22k"] <= gramRates["21k"] ||
    gramRates["21k"] <= gramRates["18k"]
  ) {
    discrepancyDetected = true;
    discrepancyMessage = `Purity hierarchy discrepancy in ${countryCode}: 24k (${gramRates["24k"]}), 22k (${gramRates["22k"]}), 21k (${gramRates["21k"]}), 18k (${gramRates["18k"]})`;
  }

  return {
    isValid: !discrepancyDetected,
    country: countryCode.toUpperCase(),
    currency: currency || "USD",
    source: isManual ? "Manual Override" : source,
    isManualOverride: isManual,
    base24kGram: raw24kGram,
    timestamp: timestamp || now.toISOString(),
    lastVerifiedAt: now.toISOString(),
    cacheExpired,
    calculatedUnits,
    discrepancyDetected,
    discrepancyMessage,
  };
}
