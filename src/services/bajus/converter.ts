import { UnitCalculations } from "./types";

/**
 * Official Bangladeshi Weight Conversion Service
 * Standards:
 * 1 Vori (ভরি) = 11.664 Grams
 * 1 Ana (আনা) = 1/16 Vori = 0.729 Grams
 * 1 Roti (রতি) = 1/6 Ana = 0.1215 Grams
 */
export class BajusConverter {
  public static readonly GRAMS_PER_VORI = 11.664;
  public static readonly ANAS_PER_VORI = 16;
  public static readonly ROTIS_PER_ANA = 6;
  public static readonly ROTIS_PER_VORI = 96; // 16 * 6

  /**
   * Calculate all weight unit prices derived directly from Price Per Gram.
   */
  public static calculateFromGram(pricePerGram: number): UnitCalculations {
    const validGram = Math.max(0, Number(pricePerGram) || 0);
    const pricePerVori = Math.round(validGram * this.GRAMS_PER_VORI);
    const pricePerAna = Math.round(pricePerVori / this.ANAS_PER_VORI);
    const pricePerRoti = Math.round(pricePerVori / this.ROTIS_PER_VORI);

    return {
      pricePerGram: Math.round(validGram),
      pricePerVori,
      pricePerAna,
      pricePerRoti,
    };
  }

  /**
   * Calculate all weight unit prices derived directly from Price Per Vori.
   */
  public static calculateFromVori(pricePerVori: number): UnitCalculations {
    const validVori = Math.max(0, Number(pricePerVori) || 0);
    const pricePerGram = Math.round(validVori / this.GRAMS_PER_VORI);
    const pricePerAna = Math.round(validVori / this.ANAS_PER_VORI);
    const pricePerRoti = Math.round(validVori / this.ROTIS_PER_VORI);

    return {
      pricePerGram,
      pricePerVori: Math.round(validVori),
      pricePerAna,
      pricePerRoti,
    };
  }

  /**
   * Calculate exact weight of any combination (Vori, Ana, Roti, Gram) to BDT.
   */
  public static calculateCustomWeightValue(
    pricePerGram: number,
    weights: { vori?: number; ana?: number; roti?: number; gram?: number }
  ): number {
    const voriGrams = (weights.vori || 0) * this.GRAMS_PER_VORI;
    const anaGrams = (weights.ana || 0) * (this.GRAMS_PER_VORI / this.ANAS_PER_VORI);
    const rotiGrams = (weights.roti || 0) * (this.GRAMS_PER_VORI / this.ROTIS_PER_VORI);
    const customGrams = weights.gram || 0;

    const totalGrams = voriGrams + anaGrams + rotiGrams + customGrams;
    return Math.round(totalGrams * pricePerGram);
  }
}
