import { UnitCalculations } from "./types";

/**
 * Universal Gold Weight Unit Conversion Engine
 * Standards:
 * - 1 Gram = 1.0 Grams
 * - 1 Vori (ভরি) = 11.664 Grams (Official Bangladesh/Subcontinent standard)
 * - 1 Ana (আনা) = 1/16 Vori = 0.729 Grams
 * - 1 Roti (রতি) = 1/6 Ana = 0.1215 Grams (1/96 Vori)
 * - 1 Troy Ounce = 31.1034768 Grams
 * - 1 Tola = 11.6638 Grams
 */
export class UnitConverter {
  public static readonly GRAMS_PER_VORI = 11.664;
  public static readonly ANAS_PER_VORI = 16;
  public static readonly ROTIS_PER_VORI = 96;
  public static readonly GRAMS_PER_OUNCE = 31.1034768;
  public static readonly GRAMS_PER_TOLA = 11.6638;

  /**
   * Derive all weight unit prices directly from Price Per Gram.
   */
  public static calculateAllUnitsFromGram(pricePerGram: number): UnitCalculations {
    const validGram = Math.max(0, Number(pricePerGram) || 0);

    const pricePerVori = Math.round(validGram * this.GRAMS_PER_VORI);
    const pricePerAna = Math.round(pricePerVori / this.ANAS_PER_VORI);
    const pricePerRoti = Math.round(pricePerVori / this.ROTIS_PER_VORI);
    const pricePerOunce = Math.round(validGram * this.GRAMS_PER_OUNCE);
    const pricePerTola = Math.round(validGram * this.GRAMS_PER_TOLA);

    return {
      pricePerGram: Math.round(validGram),
      pricePerVori,
      pricePerAna,
      pricePerRoti,
      pricePerOunce,
      pricePerTola,
    };
  }

  /**
   * Derive all weight unit prices directly from Price Per Vori.
   */
  public static calculateAllUnitsFromVori(pricePerVori: number): UnitCalculations {
    const validVori = Math.max(0, Number(pricePerVori) || 0);
    const pricePerGram = Math.round(validVori / this.GRAMS_PER_VORI);
    return this.calculateAllUnitsFromGram(pricePerGram);
  }

  /**
   * Derive all weight unit prices directly from Price Per Ana (আনা).
   */
  public static calculateAllUnitsFromAna(pricePerAna: number): UnitCalculations {
    const validAna = Math.max(0, Number(pricePerAna) || 0);
    const pricePerVori = validAna * this.ANAS_PER_VORI;
    const pricePerGram = pricePerVori / this.GRAMS_PER_VORI;
    return this.calculateAllUnitsFromGram(pricePerGram);
  }

  /**
   * Derive all weight unit prices directly from Price Per Ounce (USD/International standard).
   */
  public static calculateAllUnitsFromOunce(pricePerOunce: number): UnitCalculations {
    const validOunce = Math.max(0, Number(pricePerOunce) || 0);
    const pricePerGram = validOunce / this.GRAMS_PER_OUNCE;
    return this.calculateAllUnitsFromGram(pricePerGram);
  }
}
