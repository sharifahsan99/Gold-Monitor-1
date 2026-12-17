import { SchedulerConfig, ScheduleIntervalMinutes } from "./SchedulerConfig";
import { LockManager } from "./LockManager";
import { HealthTracker } from "./HealthTracker";
import { JobQueueManager, AutomationJob } from "../jobs/JobQueueManager";
import { AutomationWorker, WorkerExecutionResult, NotificationEventHook } from "../jobs/Worker";
import { ProviderManager } from "../providers/ProviderManager";
import { Logger } from "../logs/Logger";
import { CountryCode } from "../types";

export interface SchedulerRunSummary {
  runId: string;
  startedAtIso: string;
  completedAtIso: string;
  totalProviders: number;
  successfulCount: number;
  failedCount: number;
  skippedCount: number;
  executionTimeMs: number;
  nextScheduledRunIso: string;
  results: WorkerExecutionResult[];
}

export class Scheduler {
  private static instance: Scheduler;

  private timer: NodeJS.Timeout | null = null;
  private isSchedulerRunning: boolean = false;
  private lastRunIso: string | null = null;
  private lastSummary: SchedulerRunSummary | null = null;

  private config = SchedulerConfig.getInstance();
  private lockManager = LockManager.getInstance();
  private healthTracker = HealthTracker.getInstance();
  private jobQueueManager = JobQueueManager.getInstance();
  private providerManager = ProviderManager.getInstance();
  private worker = new AutomationWorker();
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): Scheduler {
    if (!Scheduler.instance) {
      Scheduler.instance = new Scheduler();
    }
    return Scheduler.instance;
  }

  /**
   * Start or restart the background schedule timer based on configured interval.
   */
  public start(): void {
    const settings = this.config.getSettings();
    const intervalMins = settings.intervalMinutes;

    if (this.timer) {
      clearInterval(this.timer);
    }

    this.logger.info("Scheduler", `Scheduler initialized & started with interval: ${intervalMins} minutes.`);

    const intervalMs = intervalMins * 60 * 1000;
    this.timer = setInterval(async () => {
      await this.runScheduledCycle();
    }, intervalMs);
  }

  /**
   * Change scheduler interval dynamically (Admin Settings: 15m, 30m, 1h, 2h, 6h, 12h, 24h).
   */
  public updateInterval(minutes: ScheduleIntervalMinutes): void {
    this.config.setInterval(minutes);
    this.logger.info("Scheduler", `Admin updated interval setting to ${minutes} minutes. Restarting schedule timer.`);
    this.start();
  }

  /**
   * Stop the background scheduler timer.
   */
  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.logger.info("Scheduler", "Scheduler timer stopped.");
    }
  }

  /**
   * Primary Execution Cycle:
   * Acquires Lock -> Creates Provider Jobs -> Spawns Workers (Concurrent) -> Logs Results -> Releases Lock.
   */
  public async runScheduledCycle(): Promise<SchedulerRunSummary | null> {
    const runId = `cycle_${Date.now()}`;
    const startedAtIso = new Date().toISOString();

    // 1. Lock check to prevent duplicate execution
    if (!this.lockManager.acquireLock(runId)) {
      this.logger.warn("Scheduler", `[${runId}] Scheduler cycle skipped because another execution is locked.`);
      return null;
    }

    this.isSchedulerRunning = true;
    this.lastRunIso = startedAtIso;
    this.logger.info("Scheduler", `[Scheduler Started] Run ID: ${runId}`);

    const providers = this.providerManager.getAllProviders();
    const nextScheduledIso = this.calculateNextRunIso();

    // 2. Queue jobs for every registered country provider
    const jobs: AutomationJob[] = [];
    for (const provider of providers) {
      const job = this.jobQueueManager.enqueueJob(provider.countryCode, provider.countryName);
      this.healthTracker.register(provider.countryCode, provider.sourceName, provider.sourceUrl);
      jobs.push(job);
    }

    // 3. Worker Execution Pool with Concurrency Limiter
    const results: WorkerExecutionResult[] = [];
    const maxConcurrency = this.config.getSettings().maxConcurrentJobs;

    // Process in batches matching concurrency limit
    for (let i = 0; i < jobs.length; i += maxConcurrency) {
      const batch = jobs.slice(i, i + maxConcurrency);
      const batchResults = await Promise.all(
        batch.map((job) => this.worker.executeJob(job, nextScheduledIso))
      );
      results.push(...batchResults);
    }

    const completedAtIso = new Date().toISOString();
    const executionTimeMs = Date.now() - new Date(startedAtIso).getTime();

    let successfulCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    for (const res of results) {
      if (res.success) {
        if (res.skipped) skippedCount++;
        else successfulCount++;
      } else {
        failedCount++;
      }
    }

    const summary: SchedulerRunSummary = {
      runId,
      startedAtIso,
      completedAtIso,
      totalProviders: providers.length,
      successfulCount,
      failedCount,
      skippedCount,
      executionTimeMs,
      nextScheduledRunIso: nextScheduledIso,
      results,
    };

    this.lastSummary = summary;
    this.isSchedulerRunning = false;

    // 4. Release Lock
    this.lockManager.releaseLock(runId);

    this.logger.info(
      "Scheduler",
      `[Scheduler Completed] Run ID: ${runId} in ${executionTimeMs}ms. Updated: ${successfulCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`
    );

    return summary;
  }

  public registerNotificationHook(hook: NotificationEventHook): void {
    this.worker.registerNotificationHook(hook);
  }

  public calculateNextRunIso(): string {
    const intervalMins = this.config.getSettings().intervalMinutes;
    const base = this.lastRunIso ? new Date(this.lastRunIso).getTime() : Date.now();
    return new Date(base + intervalMins * 60 * 1000).toISOString();
  }

  public getStatus(): {
    isRunning: boolean;
    intervalMinutes: number;
    lastRunIso: string | null;
    nextScheduledRunIso: string;
    lastSummary: SchedulerRunSummary | null;
  } {
    return {
      isRunning: this.isSchedulerRunning,
      intervalMinutes: this.config.getSettings().intervalMinutes,
      lastRunIso: this.lastRunIso,
      nextScheduledRunIso: this.calculateNextRunIso(),
      lastSummary: this.lastSummary,
    };
  }
}
