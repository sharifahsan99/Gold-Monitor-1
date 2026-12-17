import { BajusRepository } from "./repository";
import { BajusScheduler } from "./scheduler";
import { BajusConverter } from "./converter";
import {
  BajusDatabaseRecord,
  PriceHistoryRecord,
  SyncLogEntry,
  BajusSchedulerStatus,
} from "./types";

export class BajusService {
  private static instance: BajusService;

  public repository: BajusRepository;
  public scheduler: BajusScheduler;

  private constructor() {
    this.repository = new BajusRepository();
    this.scheduler = new BajusScheduler(this.repository);
    const isServerless = Boolean(
      process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
    );
    if (!isServerless) {
      this.scheduler.start(15); // Check BAJUS every 15 minutes automatically
    }
  }

  public static getInstance(): BajusService {
    if (!BajusService.instance) {
      BajusService.instance = new BajusService();
    }
    return BajusService.instance;
  }

  public getLatestData(): BajusDatabaseRecord {
    return this.repository.getLatest();
  }

  public getPriceHistory(): PriceHistoryRecord[] {
    return this.repository.getHistory();
  }

  public getSyncLogs(limit: number = 50): SyncLogEntry[] {
    return this.repository.getLogs(limit);
  }

  public getSchedulerStatus(): BajusSchedulerStatus {
    return this.repository.getSchedulerStatus();
  }

  public async triggerManualSync(): Promise<{
    success: boolean;
    changed: boolean;
    message: string;
    version: number;
  }> {
    return await this.scheduler.performSyncNow(true);
  }

  public calculateWeightValue(
    pricePerGram: number,
    weights: { vori?: number; ana?: number; roti?: number; gram?: number }
  ): number {
    return BajusConverter.calculateCustomWeightValue(pricePerGram, weights);
  }
}

export const bajusService = BajusService.getInstance();
