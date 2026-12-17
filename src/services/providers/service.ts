import { GlobalGoldRepository } from "./repository";
import { GlobalGoldScheduler } from "./scheduler";
import { ProviderRegistry } from "./registry";
import {
  CountryGoldData,
  GlobalPriceHistoryRecord,
  GlobalSyncLog,
  CountryProviderStatus,
} from "./types";

export class GlobalGoldService {
  private static instance: GlobalGoldService;

  public repository: GlobalGoldRepository;
  public scheduler: GlobalGoldScheduler;
  public registry: ProviderRegistry;

  private constructor() {
    this.registry = ProviderRegistry.getInstance();
    this.repository = new GlobalGoldRepository();
    this.scheduler = new GlobalGoldScheduler(this.repository);
    const isServerless = Boolean(
      process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
    );
    if (!isServerless) {
      this.scheduler.start(15); // Auto check all providers every 15 minutes

      // Perform immediate initial sync on startup to populate live GoldR rates directly
      this.triggerManualSync().catch((err) => {
        console.error("[GlobalGoldService] Initial sync error:", err);
      });
    }
  }

  public static getInstance(): GlobalGoldService {
    if (!GlobalGoldService.instance) {
      GlobalGoldService.instance = new GlobalGoldService();
    }
    return GlobalGoldService.instance;
  }

  public getAllCountriesData(): Record<string, CountryGoldData> {
    return this.repository.getAllCountriesData();
  }

  public getCountryData(countryCode: string): CountryGoldData | undefined {
    return this.repository.getCountryData(countryCode);
  }

  public getStatuses(): CountryProviderStatus[] {
    return this.repository.getStatuses();
  }

  public getSyncLogs(limit: number = 50, countryFilter?: string): GlobalSyncLog[] {
    return this.repository.getLogs(limit, countryFilter);
  }

  public getPriceHistory(countryFilter?: string): GlobalPriceHistoryRecord[] {
    return this.repository.getHistory(countryFilter);
  }

  public async triggerManualSync(targetCountryCode?: string) {
    return await this.scheduler.executeSync(targetCountryCode);
  }

  public saveManualRates(countryCode: string, rates: Record<string, number>, customSource?: string) {
    return this.repository.saveManualRates(countryCode, rates as any, customSource);
  }

  public setAutoUpdate(enabled: boolean) {
    return this.scheduler.setAutoUpdate(enabled);
  }

  public setIntervalMinutes(minutes: number) {
    return this.scheduler.setIntervalMinutes(minutes);
  }

  public isAutoUpdateEnabled() {
    return this.scheduler.isAutoUpdateEnabled();
  }

  public getIntervalMinutes() {
    return this.scheduler.getIntervalMinutes();
  }

  public getNextCheckIso() {
    return this.scheduler.getNextCheckIso();
  }
}

export const globalGoldService = GlobalGoldService.getInstance();
