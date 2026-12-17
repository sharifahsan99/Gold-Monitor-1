import { Logger } from "../logs/Logger";
import { ConfigurationManager } from "../config/ConfigurationManager";

export class RetryService {
  private static instance: RetryService;
  private logger = Logger.getInstance();
  private configManager = ConfigurationManager.getInstance();

  private constructor() {}

  public static getInstance(): RetryService {
    if (!RetryService.instance) {
      RetryService.instance = new RetryService();
    }
    return RetryService.instance;
  }

  /**
   * Execute an async operation with configurable retry delays (30s, 60s, 120s as specified).
   */
  public async executeWithRetry<T>(
    operation: () => Promise<T>,
    scope: string,
    customDelaysMs?: number[]
  ): Promise<{ result: T | null; attempts: number; success: boolean; lastError?: string }> {
    const config = this.configManager.getConfig();
    const delays = customDelaysMs || config.retryDelaysMs; // e.g. [30000, 60000, 120000]
    let attempts = 0;
    let lastError = "";

    for (let i = 0; i <= delays.length; i++) {
      attempts++;
      try {
        const result = await operation();
        return { result, attempts, success: true };
      } catch (err: any) {
        lastError = err?.message || String(err);
        this.logger.warn(scope, `Attempt ${attempts} failed: ${lastError}`);

        if (i < delays.length) {
          const delay = delays[i];
          this.logger.info(scope, `Waiting ${delay / 1000}s before retry attempt ${attempts + 1}...`);
          await new Promise((res) => setTimeout(res, Math.min(delay, 5000))); // Cap for quick UI responsiveness if needed
        }
      }
    }

    this.logger.error(scope, `All ${attempts} execution attempts failed. Last error: ${lastError}`);
    return { result: null, attempts, success: false, lastError };
  }
}
