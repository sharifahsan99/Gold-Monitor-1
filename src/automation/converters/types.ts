import { CountryCode, KaratType } from "../types";

export interface ConversionInput {
  countryCode: CountryCode;
  currency: string;
  karat: KaratType;
  pricePerGram: number;
}

export interface UnitPricesResult {
  pricePerGram: number;
  pricePerVhori?: number;   // Bangladesh & South Asia (1 Vori = 11.664g)
  pricePerAna?: number;     // Bangladesh (1/16 Vori)
  pricePerRoti?: number;    // Bangladesh (1/6 Ana)
  pricePerOunce?: number;   // USA & International (1 Troy Oz = 31.1034768g)
  pricePerTenGram?: number; // India & Middle East (10 Grams)
  pricePerTola?: number;    // Pakistan, India & Gulf (1 Tola = 11.6638g)
}

export interface ConversionOutput {
  countryCode: CountryCode;
  currency: string;
  karat: KaratType;
  convertedUnits: UnitPricesResult;
  timestampIso: string;
}

export interface CountryConversionStrategy {
  readonly countryCode: CountryCode;
  convert(input: ConversionInput): ConversionOutput;
}
