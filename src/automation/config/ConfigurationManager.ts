import { AutomationConfig } from "../types";

export class ConfigurationManager {
  private static instance: ConfigurationManager;
  private config: AutomationConfig;

  private constructor() {
    this.config = {
      cronIntervalMinutes: Number(process.env.GOLD_SYNC_INTERVAL_MINUTES) || 60,
      maxRetryAttempts: Number(process.env.GOLD_MAX_RETRIES) || 3,
      retryDelaysMs: [30000, 60000, 120000], // 30s, 60s, 120s as per spec
      httpTimeoutMs: Number(process.env.GOLD_HTTP_TIMEOUT) || 15000, // 15s as per spec
      cacheTtlSeconds: 3600,
      autoUpdateEnabled: process.env.GOLD_AUTO_UPDATE !== "false",
      notificationWebhookUrl: process.env.ADMIN_NOTIFICATION_WEBHOOK || "",
    };
  }

  public static getInstance(): ConfigurationManager {
    if (!ConfigurationManager.instance) {
      ConfigurationManager.instance = new ConfigurationManager();
    }
    return ConfigurationManager.instance;
  }

  public getConfig(): Readonly<AutomationConfig> {
    return this.config;
  }

  public updateConfig(partial: Partial<AutomationConfig>): Readonly<AutomationConfig> {
    this.config = { ...this.config, ...partial };
    return this.config;
  }

  public getIntervalMinutes(): number {
    return this.config.cronIntervalMinutes;
  }

  public setIntervalMinutes(minutes: number): void {
    if (minutes > 0) {
      this.config.cronIntervalMinutes = minutes;
    }
  }
}
