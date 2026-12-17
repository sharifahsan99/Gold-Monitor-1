import { BajusRepository } from "./repository";
import { BajusParser } from "./parser";
import { BajusValidator } from "./validator";

export class BajusScheduler {
  private repository: BajusRepository;
  private timer: NodeJS.Timeout | null = null;
  private isSyncing: boolean = false;

  constructor(repository: BajusRepository) {
    this.repository = repository;
  }

  /**
   * Start automated background checking.
   */
  public start(intervalMinutes: number = 15): void {
    if (this.timer) {
      clearInterval(this.timer);
    }

    const intervalMs = intervalMinutes * 60 * 1000;
    this.repository.updateSchedulerStatus({
      isAutoSyncEnabled: true,
      checkIntervalMinutes: intervalMinutes,
      nextScheduledCheckIso: new Date(Date.now() + intervalMs).toISOString(),
    });

    this.timer = setInterval(() => {
      this.performScheduledCheck();
    }, intervalMs);

    this.repository.addLog("INFO", `Automated BAJUS background scheduler started (Interval: ${intervalMinutes}m).`);
    
    // Trigger initial check asynchronously
    setTimeout(() => {
      this.performScheduledCheck();
    }, 2000);
  }

  /**
   * Stop automated background scheduler.
   */
  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.repository.updateSchedulerStatus({
      isAutoSyncEnabled: false,
      nextScheduledCheckIso: null,
    });
    this.repository.addLog("INFO", "BAJUS background scheduler stopped.");
  }

  /**
   * Execute manual or scheduled sync with retry & error handling.
   */
  public async performSyncNow(isManualTrigger: boolean = false): Promise<{
    success: boolean;
    changed: boolean;
    message: string;
    version: number;
  }> {
    if (this.isSyncing) {
      return {
        success: false,
        changed: false,
        message: "Sync already in progress.",
        version: this.repository.getLatest().version,
      };
    }

    this.isSyncing = true;
    const triggerName = isManualTrigger ? "Manual User Trigger" : "Scheduled Background Check";
    this.repository.addLog("INFO", `Executing BAJUS Sync (${triggerName})...`);

    let attempt = 0;
    const maxRetries = 3;
    let lastError = "";

    while (attempt < maxRetries) {
      attempt++;
      try {
        const parseResult = await BajusParser.fetchAndParseOfficialRates();

        const nowIso = new Date().toISOString();
        this.repository.updateSchedulerStatus({
          lastCheckIso: nowIso,
          sourceStatusCode: parseResult.statusCode,
          nextScheduledCheckIso: new Date(Date.now() + this.repository.getSchedulerStatus().checkIntervalMinutes * 60 * 1000).toISOString(),
        });

        if (!parseResult.success) {
          lastError = parseResult.errorMessage || `Attempt ${attempt} failed with HTTP status ${parseResult.statusCode}`;
          this.repository.addLog("WARN", `BAJUS sync attempt ${attempt}/${maxRetries} failed: ${lastError}`);

          if (attempt < maxRetries) {
            // Exponential backoff wait: 2s, 4s
            const backoffMs = Math.pow(2, attempt) * 1000;
            await new Promise((resolve) => setTimeout(resolve, backoffMs));
            continue;
          }

          // All attempts failed
          this.repository.updateSchedulerStatus({
            sourceStatus: "OFFLINE",
            consecutiveFailures: this.repository.getSchedulerStatus().consecutiveFailures + 1,
          });

          this.repository.addLog("ERROR", `BAJUS sync failed after ${maxRetries} attempts. Retrying on next schedule cycle.`);
          this.isSyncing = false;
          return {
            success: false,
            changed: false,
            message: lastError,
            version: this.repository.getLatest().version,
          };
        }

        // Validate extracted rates
        const validation = BajusValidator.validateParsedRates(parseResult.rates);
        if (!validation.isValid) {
          this.repository.addLog("ERROR", "Extracted BAJUS rates failed validation check! Aborting database write to protect data integrity.", {
            errors: validation.errors,
          });
          this.isSyncing = false;
          return {
            success: false,
            changed: false,
            message: `Validation error: ${validation.errors.join("; ")}`,
            version: this.repository.getLatest().version,
          };
        }

        // Update database if rates changed
        const updateResult = this.repository.updateRatesIfChanged(parseResult.rates);

        this.repository.updateSchedulerStatus({
          sourceStatus: "ONLINE",
          consecutiveFailures: 0,
          lastSuccessfulUpdateIso: nowIso,
        });

        this.isSyncing = false;
        return {
          success: true,
          changed: updateResult.changed,
          message: updateResult.changed
            ? `Successfully detected official BAJUS price change! Updated to version ${updateResult.version}.`
            : "Sync successful. BAJUS official prices are unchanged.",
          version: updateResult.version,
        };
      } catch (err: any) {
        lastError = err?.message || "Unexpected exception during BAJUS sync";
        this.repository.addLog("ERROR", `Unexpected error during sync attempt ${attempt}: ${lastError}`);
      }
    }

    this.isSyncing = false;
    return {
      success: false,
      changed: false,
      message: lastError,
      version: this.repository.getLatest().version,
    };
  }

  private async performScheduledCheck(): Promise<void> {
    await this.performSyncNow(false);
  }
}
