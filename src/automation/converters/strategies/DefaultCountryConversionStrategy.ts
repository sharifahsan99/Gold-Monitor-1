import { CountryConversionStrategy, ConversionInput, ConversionOutput, UnitPricesResult } from "../types";
import { CountryCode } from "../../types";

export class DefaultCountryConversionStrategy implements CountryConversionStrategy {
  public readonly countryCode: CountryCode;

  public static readonly GRAMS_PER_OUNCE = 31.1034768;
  public static readonly GRAMS_PER_TOLA = 11.6638;

  constructor(countryCode: CountryCode = "DEFAULT") {
    this.countryCode = countryCode.toUpperCase();
  }

  public convert(input: ConversionInput): ConversionOutput {
    const { pricePerGram, currency, karat, countryCode } = input;

    if (typeof pricePerGram !== "number" || isNaN(pricePerGram) || !isFinite(pricePerGram) || pricePerGram <= 0) {
      throw new Error(`[DefaultCountryConversionStrategy] Price per gram must be a positive number. Got: ${pricePerGram}`);
    }

    const gramPrice = Math.round(pricePerGram * 100) / 100;
    const code = (countryCode || this.countryCode).toUpperCase();

    const units: UnitPricesResult = {
      pricePerGram: gramPrice,
    };

    // Country-specific unit calculations
    if (code === "US" || code === "DEFAULT") {
      units.pricePerOunce = Math.round(gramPrice * DefaultCountryConversionStrategy.GRAMS_PER_OUNCE * 100) / 100;
    }

    if (code === "IN") {
      units.pricePerTenGram = Math.round(gramPrice * 10 * 100) / 100;
      units.pricePerTola = Math.round(gramPrice * DefaultCountryConversionStrategy.GRAMS_PER_TOLA * 100) / 100;
      units.pricePerOunce = Math.round(gramPrice * DefaultCountryConversionStrategy.GRAMS_PER_OUNCE * 100) / 100;
    }

    if (code === "PK") {
      units.pricePerTola = Math.round(gramPrice * DefaultCountryConversionStrategy.GRAMS_PER_TOLA * 100) / 100;
      units.pricePerTenGram = Math.round(gramPrice * 10 * 100) / 100;
    }

    if (code === "SA") {
      units.pricePerTenGram = Math.round(gramPrice * 10 * 100) / 100;
      units.pricePerOunce = Math.round(gramPrice * DefaultCountryConversionStrategy.GRAMS_PER_OUNCE * 100) / 100;
      units.pricePerTola = Math.round(gramPrice * DefaultCountryConversionStrategy.GRAMS_PER_TOLA * 100) / 100;
    }

    return {
      countryCode: code,
      currency: (currency || "USD").toUpperCase(),
      karat,
      convertedUnits: units,
      timestampIso: new Date().toISOString(),
    };
  }
}
