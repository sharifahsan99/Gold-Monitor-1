import { ProviderManager } from "../providers/ProviderManager";
import { ValidationService } from "../services/ValidationService";
import { NormalizationService } from "../services/NormalizationService";
import { DatabaseRepository } from "../repositories/DatabaseRepository";
import { HistoryRepository } from "../repositories/HistoryRepository";
import { HealthMonitor } from "../services/HealthMonitor";
import { NotificationService } from "../services/NotificationService";
import { Scheduler } from "../scheduler/Scheduler";
import { Logger } from "../logs/Logger";
import { SyncResult, CountryCode } from "../types";

export class AutomationEngine {
  private static instance: AutomationEngine;
  private providerManager = ProviderManager.getInstance();
  private validationService = ValidationService.getInstance();
  private normalizationService = NormalizationService.getInstance();
  private dbRepository = DatabaseRepository.getInstance();
  private historyRepository = HistoryRepository.getInstance();
  private healthMonitor = HealthMonitor.getInstance();
  private notificationService = NotificationService.getInstance();
  private scheduler = Scheduler.getInstance();
  private logger = Logger.getInstance();

  private isSyncing: boolean = false;

  private constructor() {}

  public static getInstance(): AutomationEngine {
    if (!AutomationEngine.instance) {
      AutomationEngine.instance = new AutomationEngine();
    }
    return AutomationEngine.instance;
  }

  /**
   * Initializes background scheduler.
   */
  public initialize(): void {
    this.logger.info("AutomationEngine", "Initializing Gold Price Automation Foundation Engine...");
    this.scheduler.start();
  }

  /**
   * Execute full sync pipeline via Scheduler run cycle.
   */
  public async runSyncAll(): Promise<SyncResult> {
    const summary = await this.scheduler.runScheduledCycle();
    if (!summary) {
      return {
        jobId: `locked_${Date.now()}`,
        startedAtIso: new Date().toISOString(),
        completedAtIso: new Date().toISOString(),
        totalProviders: this.providerManager.getAllProviders().length,
        successfulProviders: 0,
        failedProviders: 0,
        updatedCountries: [],
        unchangedCountries: [],
        errors: [{ countryCode: "GLOBAL", error: "Scheduler cycle locked or currently executing." }],
      };
    }

    const updatedCountries: CountryCode[] = [];
    const unchangedCountries: CountryCode[] = [];
    const errors: Array<{ countryCode: CountryCode; error: string }> = [];

    for (const res of summary.results) {
      if (res.success) {
        if (res.skipped) {
          unchangedCountries.push(res.countryCode as CountryCode);
        } else {
          updatedCountries.push(res.countryCode as CountryCode);
        }
      } else {
        errors.push({ countryCode: res.countryCode as CountryCode, error: res.errorMessage || "Unknown provider error" });
      }
    }

    return {
      jobId: summary.runId,
      startedAtIso: summary.startedAtIso,
      completedAtIso: summary.completedAtIso,
      totalProviders: summary.totalProviders,
      successfulProviders: summary.successfulCount + summary.skippedCount,
      failedProviders: summary.failedCount,
      updatedCountries,
      unchangedCountries,
      errors,
    };
  }
}
