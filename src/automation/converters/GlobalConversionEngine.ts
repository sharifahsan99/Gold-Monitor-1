import { CountryConversionStrategy, ConversionInput, ConversionOutput } from "./types";
import { BangladeshConversionStrategy } from "./strategies/BangladeshConversionStrategy";
import { DefaultCountryConversionStrategy } from "./strategies/DefaultCountryConversionStrategy";
import { CountryCode } from "../types";
import { Logger } from "../logs/Logger";

export class GlobalConversionEngine {
  private static instance: GlobalConversionEngine;
  private strategies: Map<CountryCode, CountryConversionStrategy> = new Map();
  private logger = Logger.getInstance();

  private constructor() {
    // Register initial launch country strategies
    this.registerStrategy(new BangladeshConversionStrategy());
    this.registerStrategy(new DefaultCountryConversionStrategy("US"));
    this.registerStrategy(new DefaultCountryConversionStrategy("IN"));
    this.registerStrategy(new DefaultCountryConversionStrategy("PK"));
    this.registerStrategy(new DefaultCountryConversionStrategy("SA"));
  }

  public static getInstance(): GlobalConversionEngine {
    if (!GlobalConversionEngine.instance) {
      GlobalConversionEngine.instance = new GlobalConversionEngine();
    }
    return GlobalConversionEngine.instance;
  }

  /**
   * Register or override a country conversion strategy dynamically.
   */
  public registerStrategy(strategy: CountryConversionStrategy): void {
    const code = strategy.countryCode.toUpperCase();
    this.strategies.set(code, strategy);
    this.logger.info("GlobalConversionEngine", `Registered unit conversion strategy for country: ${code}`);
  }

  /**
   * Main Conversion Execution method.
   * Validates input, locates country-specific strategy, and calculates financial unit conversions.
   */
  public convert(input: ConversionInput): ConversionOutput {
    if (!input) {
      throw new Error("[GlobalConversionEngine] Conversion input cannot be null or undefined");
    }

    const { countryCode, pricePerGram } = input;

    // Strict Input Validation
    if (typeof pricePerGram !== "number" || isNaN(pricePerGram) || !isFinite(pricePerGram) || pricePerGram <= 0) {
      throw new Error(`[GlobalConversionEngine] Invalid price per gram provided: ${pricePerGram}`);
    }

    const code = (countryCode || "US").toUpperCase();
    let strategy = this.strategies.get(code);

    if (!strategy) {
      // Fallback to default strategy if dedicated strategy not registered yet
      strategy = new DefaultCountryConversionStrategy(code);
    }

    return strategy.convert(input);
  }
}
