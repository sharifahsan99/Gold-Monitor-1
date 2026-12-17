export type ScheduleIntervalMinutes = 15 | 30 | 60 | 120 | 360 | 720 | 1440;

export interface SchedulerSettings {
  intervalMinutes: ScheduleIntervalMinutes;
  maxConcurrentJobs: number;
  providerTimeoutMs: number;
  retryDelaysMs: number[];
  maxRetryAttempts: number;
  autoStart: boolean;
}

export class SchedulerConfig {
  private static instance: SchedulerConfig;

  private settings: SchedulerSettings = {
    intervalMinutes: 60, // Default 1 Hour
    maxConcurrentJobs: 5, // Concurrent execution limit
    providerTimeoutMs: 15000, // 15 seconds
    retryDelaysMs: [30000, 60000, 120000], // 30s, 60s, 120s
    maxRetryAttempts: 3,
    autoStart: true,
  };

  private constructor() {}

  public static getInstance(): SchedulerConfig {
    if (!SchedulerConfig.instance) {
      SchedulerConfig.instance = new SchedulerConfig();
    }
    return SchedulerConfig.instance;
  }

  public getSettings(): Readonly<SchedulerSettings> {
    return this.settings;
  }

  public setInterval(minutes: ScheduleIntervalMinutes): void {
    const validIntervals: ScheduleIntervalMinutes[] = [15, 30, 60, 120, 360, 720, 1440];
    if (validIntervals.includes(minutes)) {
      this.settings.intervalMinutes = minutes;
    } else {
      throw new Error(`Invalid schedule interval: ${minutes}. Must be one of: 15, 30, 60, 120, 360, 720, 1440.`);
    }
  }

  public setMaxConcurrentJobs(limit: number): void {
    if (limit > 0) {
      this.settings.maxConcurrentJobs = limit;
    }
  }
}
