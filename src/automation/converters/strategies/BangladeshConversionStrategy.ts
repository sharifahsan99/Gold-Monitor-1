import { CountryConversionStrategy, ConversionInput, ConversionOutput, UnitPricesResult } from "../types";

export class BangladeshConversionStrategy implements CountryConversionStrategy {
  public readonly countryCode = "BD";

  // Official BAJUS / Standard Bangladesh Weight Standards
  public static readonly GRAMS_PER_VORI = 11.664;
  public static readonly ANA_PER_VORI = 16;
  public static readonly ROTI_PER_ANA = 6;
  public static readonly GRAMS_PER_OUNCE = 31.1034768;

  public convert(input: ConversionInput): ConversionOutput {
    const { pricePerGram, currency, karat, countryCode } = input;

    // Strict Input Validation
    if (typeof pricePerGram !== "number" || isNaN(pricePerGram) || !isFinite(pricePerGram)) {
      throw new Error(`[BangladeshConversionStrategy] Invalid numeric input price: ${pricePerGram}`);
    }

    if (pricePerGram <= 0) {
      throw new Error(`[BangladeshConversionStrategy] Price per gram must be a positive non-zero number (got: ${pricePerGram})`);
    }

    // Financial Precision Calculations
    // 1. Gram
    const gramPrice = Math.round(pricePerGram * 100) / 100;

    // 2. Vori = Gram Price * 11.664
    const rawVori = gramPrice * BangladeshConversionStrategy.GRAMS_PER_VORI;
    const voriPrice = Math.round(rawVori);

    // 3. Ana = 1/16 Vori Price
    const rawAna = voriPrice / BangladeshConversionStrategy.ANA_PER_VORI;
    const anaPrice = Math.round(rawAna);

    // 4. Roti = 1/6 Ana Price
    const rawRoti = anaPrice / BangladeshConversionStrategy.ROTI_PER_ANA;
    const rotiPrice = Math.round(rawRoti);

    // 5. Troy Ounce (reference)
    const ouncePrice = Math.round(gramPrice * BangladeshConversionStrategy.GRAMS_PER_OUNCE);

    const convertedUnits: UnitPricesResult = {
      pricePerGram: gramPrice,
      pricePerVhori: voriPrice,
      pricePerAna: anaPrice,
      pricePerRoti: rotiPrice,
      pricePerOunce: ouncePrice,
    };

    return {
      countryCode: countryCode.toUpperCase(),
      currency: (currency || "BDT").toUpperCase(),
      karat,
      convertedUnits,
      timestampIso: new Date().toISOString(),
    };
  }
}
