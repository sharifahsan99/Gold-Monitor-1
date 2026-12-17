import { GoldPriceProvider } from "./GoldPriceProvider";
import { CountryCode } from "../types";
import { HealthMonitor } from "../services/HealthMonitor";
import { Logger } from "../logs/Logger";

import { BangladeshProvider } from "./countries/BangladeshProvider";
import { UnitedStatesProvider } from "./countries/UnitedStatesProvider";
import { IndiaProvider } from "./countries/IndiaProvider";
import { PakistanProvider } from "./countries/PakistanProvider";
import { SaudiArabiaProvider } from "./countries/SaudiArabiaProvider";
import { LivePriceOfGoldProvider } from "./countries/LivePriceOfGoldProvider";

export class ProviderManager {
  private static instance: ProviderManager;
  private providers: Map<CountryCode, GoldPriceProvider> = new Map();
  private healthMonitor = HealthMonitor.getInstance();
  private logger = Logger.getInstance();

  private constructor() {
    // Automatically register launch country providers
    // Bangladesh provider stays strictly on BAJUS / Goldr.org script
    this.registerProvider(new BangladeshProvider());
    this.registerProvider(new UnitedStatesProvider());
    this.registerProvider(new IndiaProvider());
    this.registerProvider(new PakistanProvider());
    this.registerProvider(new SaudiArabiaProvider());
    this.registerProvider(new LivePriceOfGoldProvider());
  }

  public static getInstance(): ProviderManager {
    if (!ProviderManager.instance) {
      ProviderManager.instance = new ProviderManager();
    }
    return ProviderManager.instance;
  }

  /**
   * Register a new country provider dynamically without modifying existing registry code.
   */
  public registerProvider(provider: GoldPriceProvider): void {
    const code = provider.countryCode.toUpperCase();
    this.providers.set(code, provider);
    this.healthMonitor.registerProvider(code, provider.sourceName, provider.sourceUrl);
    this.logger.info("ProviderManager", `Registered provider for country: ${code} (${provider.sourceName})`);
  }

  public getProvider(countryCode: CountryCode): GoldPriceProvider | undefined {
    return this.providers.get(countryCode.toUpperCase());
  }

  public getAllProviders(): GoldPriceProvider[] {
    return Array.from(this.providers.values());
  }

  public getSupportedCountries(): CountryCode[] {
    return Array.from(this.providers.keys());
  }
}
