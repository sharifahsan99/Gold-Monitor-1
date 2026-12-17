import { Logger } from "../logs/Logger";
import { ConfigurationManager } from "../config/ConfigurationManager";

export class NotificationService {
  private static instance: NotificationService;
  private logger = Logger.getInstance();
  private configManager = ConfigurationManager.getInstance();

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public async notifyAdminFailure(countryCode: string, error: string, consecutiveFailures: number): Promise<void> {
    const message = `[ALERT] Country ${countryCode} gold price fetch failed ${consecutiveFailures} times. Error: ${error}`;
    this.logger.error("NotificationService", message);

    const webhookUrl = this.configManager.getConfig().notificationWebhookUrl;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: message, countryCode, consecutiveFailures, timestamp: new Date().toISOString() }),
        });
      } catch (err: any) {
        this.logger.warn("NotificationService", `Failed to trigger webhook alert: ${err?.message}`);
      }
    }
  }

  public async notifyPriceChange(countryCode: string, changedKaratsCount: number): Promise<void> {
    const message = `[INFO] Official gold price change detected for ${countryCode} (${changedKaratsCount} rates updated).`;
    this.logger.info("NotificationService", message);
  }
}
