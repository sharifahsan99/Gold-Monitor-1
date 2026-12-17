import { ConvertedUnitPrices } from "../types";

export class ConversionService {
  private static instance: ConversionService;

  // Constants for unit conversions
  public static readonly GRAMS_PER_VHORI = 11.664;
  public static readonly GRAMS_PER_TOLA = 11.6638;
  public static readonly GRAMS_PER_OUNCE = 31.1034768;

  private constructor() {}

  public static getInstance(): ConversionService {
    if (!ConversionService.instance) {
      ConversionService.instance = new ConversionService();
    }
    return ConversionService.instance;
  }

  /**
   * Convert price per gram into all standard unit prices dynamically.
   */
  public calculateUnitPricesFromGram(pricePerGram: number): ConvertedUnitPrices {
    const gramPrice = Math.round(pricePerGram * 100) / 100;
    const vhoriPrice = Math.round(gramPrice * ConversionService.GRAMS_PER_VHORI);
    const anaPrice = Math.round(vhoriPrice / 16);
    const rotiPrice = Math.round(anaPrice / 6);
    const ouncePrice = Math.round(gramPrice * ConversionService.GRAMS_PER_OUNCE);
    const tolaPrice = Math.round(gramPrice * ConversionService.GRAMS_PER_TOLA);

    return {
      pricePerGram: gramPrice,
      pricePerVhori: vhoriPrice,
      pricePerAna: anaPrice,
      pricePerRoti: rotiPrice,
      pricePerOunce: ouncePrice,
      pricePerTola: tolaPrice,
    };
  }

  /**
   * Convert price per vhori back to gram and all units.
   */
  public calculateUnitPricesFromVhori(pricePerVhori: number): ConvertedUnitPrices {
    const gramPrice = pricePerVhori / ConversionService.GRAMS_PER_VHORI;
    return this.calculateUnitPricesFromGram(gramPrice);
  }

  /**
   * Convert price per troy ounce back to gram and all units.
   */
  public calculateUnitPricesFromOunce(pricePerOunce: number): ConvertedUnitPrices {
    const gramPrice = pricePerOunce / ConversionService.GRAMS_PER_OUNCE;
    return this.calculateUnitPricesFromGram(gramPrice);
  }
}
