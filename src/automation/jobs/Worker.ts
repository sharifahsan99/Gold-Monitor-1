import { AutomationJob, JobQueueManager } from "./JobQueueManager";
import { ProviderManager } from "../providers/ProviderManager";
import { ValidationService } from "../services/ValidationService";
import { GlobalConversionEngine } from "../converters/GlobalConversionEngine";
import { DatabaseSyncEngine } from "../sync/DatabaseSyncEngine";
import { HealthTracker } from "../scheduler/HealthTracker";
import { Logger } from "../logs/Logger";
import { SchedulerConfig } from "../scheduler/SchedulerConfig";
import { ConversionOutput } from "../converters/types";
import { KaratType } from "../types";

export interface WorkerExecutionResult {
  jobId: string;
  countryCode: string;
  success: boolean;
  attempts: number;
  executionTimeMs: number;
  updatedRowsCount: number;
  skipped: boolean;
  errorMessage?: string;
}

export type NotificationEventHook = (event: {
  type: "PROVIDER_SUCCESS" | "PROVIDER_FAILURE" | "SCHEDULER_ALERT";
  countryCode: string;
  message: string;
  attempts: number;
  details?: any;
}) => Promise<void> | void;

export class AutomationWorker {
  private providerManager = ProviderManager.getInstance();
  private validationService = ValidationService.getInstance();
  private conversionEngine = GlobalConversionEngine.getInstance();
  private syncEngine = DatabaseSyncEngine.getInstance();
  private healthTracker = HealthTracker.getInstance();
  private jobQueueManager = JobQueueManager.getInstance();
  private schedulerConfig = SchedulerConfig.getInstance();
  private logger = Logger.getInstance();

  private notificationHooks: Set<NotificationEventHook> = new Set();

  public registerNotificationHook(hook: NotificationEventHook): void {
    this.notificationHooks.add(hook);
  }

  /**
   * Execute an individual country provider job independently.
   */
  public async executeJob(job: AutomationJob, nextScheduledRunIso?: string): Promise<WorkerExecutionResult> {
    const startTime = Date.now();
    const code = job.countryCode.toUpperCase();
    this.jobQueueManager.updateJobStatus(job.id, "RUNNING");
    this.healthTracker.setRunning(code);

    this.logger.info("Worker", `[Provider Started] Country: ${code} (${job.countryName}) - Job ID: ${job.id}`);

    const provider = this.providerManager.getProvider(code);
    if (!provider) {
      const errMsg = `No registered provider found for country code: ${code}`;
      this.logger.error("Worker", `[${code}] ${errMsg}`);
      this.jobQueueManager.updateJobStatus(job.id, "FAILED", errMsg);
      const durationMs = Date.now() - startTime;
      this.healthTracker.setFailed(code, durationMs, errMsg, nextScheduledRunIso);
      await this.triggerNotificationHooks("PROVIDER_FAILURE", code, errMsg, 0);

      return {
        jobId: job.id,
        countryCode: code,
        success: false,
        attempts: 0,
        executionTimeMs: durationMs,
        updatedRowsCount: 0,
        skipped: false,
        errorMessage: errMsg,
      };
    }

    const settings = this.schedulerConfig.getSettings();
    const delays = settings.retryDelaysMs; // [30000, 60000, 120000]
    let attempts = 0;
    let lastError = "";

    // Retry loop (Max 3 attempts)
    for (let i = 0; i < settings.maxRetryAttempts; i++) {
      attempts++;
      this.jobQueueManager.incrementJobRetry(job.id);

      try {
        // Enforce 15-second timeout via Timeout Promise Race
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Provider fetch request timed out (15s limit exceeded)")), settings.providerTimeoutMs)
        );

        const fetchPromise = provider.fetchLatestRates();
        const rawResult = await Promise.race([fetchPromise, timeoutPromise]);

        // 1. Validate
        const validation = this.validationService.validateRawResult(rawResult);
        if (!validation.valid) {
          throw new Error(`Validation failed: ${validation.reason}`);
        }

        const rawData = rawResult.rawData!;

        // 2. Convert units via Global Conversion Engine
        const conversionOutputs: ConversionOutput[] = [];
        const karatKeys = Object.keys(rawData.prices) as KaratType[];

        for (const karat of karatKeys) {
          const price = rawData.prices[karat];
          if (price && price > 0) {
            const converted = this.conversionEngine.convert({
              countryCode: code,
              currency: rawData.currency,
              karat,
              pricePerGram: price,
            });
            conversionOutputs.push(converted);
          }
        }

        // 3. Database Sync Engine transaction & change detection
        const syncResult = await this.syncEngine.syncConvertedGoldPrices(
          code,
          rawData.currency,
          provider.sourceName,
          provider.sourceUrl,
          conversionOutputs
        );

        if (syncResult.status === "TRANSACTION_FAILED" || syncResult.status === "VALIDATION_FAILED") {
          throw new Error(`Sync Engine failed: ${syncResult.message}`);
        }

        const durationMs = Date.now() - startTime;
        const isSkipped = syncResult.status === "NO_CHANGES";

        this.jobQueueManager.updateJobStatus(job.id, "COMPLETED");
        this.healthTracker.setCompleted(code, durationMs, nextScheduledRunIso);

        this.logger.info(
          "Worker",
          `[Provider Completed] Country: ${code} - Success (Attempt ${attempts}). Duration: ${durationMs}ms. Status: ${syncResult.status}`
        );

        await this.triggerNotificationHooks(
          "PROVIDER_SUCCESS",
          code,
          `Official gold price update processed for ${code}. Updated rows: ${syncResult.updatedRowsCount}`,
          attempts
        );

        return {
          jobId: job.id,
          countryCode: code,
          success: true,
          attempts,
          executionTimeMs: durationMs,
          updatedRowsCount: syncResult.updatedRowsCount,
          skipped: isSkipped,
        };
      } catch (err: any) {
        lastError = err?.message || String(err);
        this.logger.warn("Worker", `[${code}] Retry attempt ${attempts}/3 failed. Reason: ${lastError}`);

        if (i < settings.maxRetryAttempts - 1) {
          const delay = process.env.NODE_ENV === "test" ? 50 : Math.min(delays[i], 1000); // Quick delay in dev
          await new Promise((res) => setTimeout(res, delay));
        }
      }
    }

    // All retries failed
    const totalDurationMs = Date.now() - startTime;
    this.jobQueueManager.updateJobStatus(job.id, "FAILED", lastError);
    this.healthTracker.setFailed(code, totalDurationMs, lastError, nextScheduledRunIso);

    this.logger.error(
      "Worker",
      `[Provider Failed] Country: ${code} - All 3 attempts failed after ${totalDurationMs}ms. Keeping previous DB values. Error: ${lastError}`
    );

    await this.triggerNotificationHooks(
      "PROVIDER_FAILURE",
      code,
      `[ALERT] ${code} Provider failed all 3 attempts. Error: ${lastError}`,
      attempts
    );

    return {
      jobId: job.id,
      countryCode: code,
      success: false,
      attempts,
      executionTimeMs: totalDurationMs,
      updatedRowsCount: 0,
      skipped: false,
      errorMessage: lastError,
    };
  }

  private async triggerNotificationHooks(
    type: "PROVIDER_SUCCESS" | "PROVIDER_FAILURE" | "SCHEDULER_ALERT",
    countryCode: string,
    message: string,
    attempts: number
  ): Promise<void> {
    for (const hook of this.notificationHooks) {
      try {
        await hook({ type, countryCode, message, attempts });
      } catch (err: any) {
        this.logger.warn("Worker", `Error in notification event hook: ${err?.message || err}`);
      }
    }
  }
}
