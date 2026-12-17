import { GlobalGoldRepository } from "./repository";
import { ProviderRegistry } from "./registry";

export class GlobalGoldScheduler {
  private repository: GlobalGoldRepository;
  private timer: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private autoUpdateEnabled: boolean = true;
  private currentIntervalMinutes: number = 60; // Default 1 hour as per spec (0 * * * *)
  private lastExecutionIso: string | null = null;

  constructor(repository: GlobalGoldRepository) {
    this.repository = repository;
  }

  public setAutoUpdate(enabled: boolean): boolean {
    this.autoUpdateEnabled = enabled;
    this.repository.addLog("GLOBAL", "INFO", `Auto-Update mode changed to: ${enabled ? "ENABLED" : "DISABLED"}`);
    if (enabled) {
      this.start(this.currentIntervalMinutes);
    } else {
      this.stop();
    }
    return this.autoUpdateEnabled;
  }

  public setIntervalMinutes(minutes: number): number {
    const validMinutes = Math.max(1, Number(minutes) || 60);
    this.currentIntervalMinutes = validMinutes;
    this.repository.addLog("GLOBAL", "INFO", `Auto-Update interval updated to ${validMinutes} minutes.`);
    if (this.autoUpdateEnabled) {
      this.start(validMinutes);
    }
    return this.currentIntervalMinutes;
  }

  public isAutoUpdateEnabled(): boolean {
    return this.autoUpdateEnabled;
  }

  public getIntervalMinutes(): number {
    return this.currentIntervalMinutes;
  }

  public getNextCheckIso(): string | null {
    if (!this.autoUpdateEnabled || !this.lastExecutionIso) {
      return new Date(Date.now() + this.currentIntervalMinutes * 60 * 1000).toISOString();
    }
    const last = new Date(this.lastExecutionIso).getTime();
    return new Date(last + this.currentIntervalMinutes * 60 * 1000).toISOString();
  }

  /**
   * Start scheduled background execution for all registered country providers.
   */
  public start(intervalMinutes: number = 60): void {
    this.currentIntervalMinutes = intervalMinutes;
    if (this.timer) {
      clearInterval(this.timer);
    }

    if (!this.autoUpdateEnabled) {
      this.repository.addLog("GLOBAL", "INFO", "Scheduler start requested but Auto-Update is currently DISABLED.");
      return;
    }

    this.timer = setInterval(() => {
      this.executeGlobalSync();
    }, intervalMinutes * 60 * 1000);

    this.repository.addLog("GLOBAL", "INFO", `Global scheduler started with ${intervalMinutes}m interval.`);

    // Trigger initial background sync asynchronously
    setTimeout(() => {
      this.executeGlobalSync();
    }, 1500);
  }

  /**
   * Stop scheduled execution.
   */
  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.repository.addLog("GLOBAL", "INFO", "Global scheduler stopped.");
  }

  /**
   * Execute sync for a single country or all registered country providers.
   */
  public async executeSync(targetCountryCode?: string): Promise<{
    success: boolean;
    syncedCountries: string[];
    details: Record<string, any>;
  }> {
    if (this.isRunning) {
      return { success: false, syncedCountries: [], details: { message: "Sync already in progress" } };
    }

    this.isRunning = true;
    this.lastExecutionIso = new Date().toISOString();
    const registry = ProviderRegistry.getInstance();
    const providers = targetCountryCode
      ? [registry.getProvider(targetCountryCode)].filter(Boolean)
      : registry.getAllProviders();

    const syncedCountries: string[] = [];
    const details: Record<string, any> = {};

    for (const provider of providers) {
      if (!provider) continue;
      const code = provider.countryCode.toUpperCase();

      try {
        const fetchResult = await provider.fetchLatestRates();
        const nowIso = new Date().toISOString();

        if (fetchResult.success) {
          const saveRes = this.repository.saveProviderResult(fetchResult);
          this.repository.updateStatus(code, {
            sourceStatus: "ONLINE",
            statusCode: fetchResult.statusCode,
            lastCheckIso: nowIso,
            lastSuccessIso: nowIso,
            consecutiveFailures: 0,
            errorMessage: undefined,
          });

          syncedCountries.push(code);
          details[code] = { success: true, changed: saveRes.changed, version: saveRes.version };
        } else {
          this.repository.updateStatus(code, {
            sourceStatus: "OFFLINE",
            statusCode: fetchResult.statusCode,
            lastCheckIso: nowIso,
            errorMessage: fetchResult.errorMessage,
          });

          this.repository.addLog(code, "ERROR", `Failed to sync ${provider.countryNameEn}: ${fetchResult.errorMessage}`);
          details[code] = { success: false, error: fetchResult.errorMessage };
        }
      } catch (err: any) {
        const errStr = err?.message || "Unexpected sync exception";
        this.repository.addLog(code, "ERROR", `Critical sync error for ${provider.countryNameEn}: ${errStr}`);
        details[code] = { success: false, error: errStr };
      }
    }

    this.isRunning = false;
    return { success: true, syncedCountries, details };
  }

  private async executeGlobalSync(): Promise<void> {
    await this.executeSync();
  }
}
