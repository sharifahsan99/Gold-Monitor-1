import { IGoldPriceProvider } from "./types";
import { BangladeshProvider } from "./countries/bangladesh";
import { USAProvider } from "./countries/usa";
import { IndiaProvider } from "./countries/india";
import { PakistanProvider } from "./countries/pakistan";
import { SaudiArabiaProvider } from "./countries/saudiArabia";

export class ProviderRegistry {
  private static instance: ProviderRegistry;
  private providers: Map<string, IGoldPriceProvider> = new Map();

  private constructor() {
    // Register initial core providers
    this.registerProvider(new BangladeshProvider());
    this.registerProvider(new USAProvider());
    this.registerProvider(new IndiaProvider());
    this.registerProvider(new PakistanProvider());
    this.registerProvider(new SaudiArabiaProvider());
  }

  public static getInstance(): ProviderRegistry {
    if (!ProviderRegistry.instance) {
      ProviderRegistry.instance = new ProviderRegistry();
    }
    return ProviderRegistry.instance;
  }

  /**
   * Register a new country provider (allows dynamic expansion to 100+ countries).
   */
  public registerProvider(provider: IGoldPriceProvider): void {
    this.providers.set(provider.countryCode.toUpperCase(), provider);
  }

  /**
   * Get provider by country code.
   */
  public getProvider(countryCode: string): IGoldPriceProvider | undefined {
    return this.providers.get(countryCode.toUpperCase());
  }

  /**
   * Get list of all registered country providers.
   */
  public getAllProviders(): IGoldPriceProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Check if a country provider exists.
   */
  public hasProvider(countryCode: string): boolean {
    return this.providers.has(countryCode.toUpperCase());
  }
}
