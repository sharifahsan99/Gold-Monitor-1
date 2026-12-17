import { CountryCode } from "../types";
import { Logger } from "../logs/Logger";

export type ProviderState = "Running" | "Waiting" | "Failed" | "Completed" | "Paused";

export interface ProviderHealthRecord {
  countryCode: CountryCode;
  providerName: string;
  sourceUrl: string;
  state: ProviderState;
  lastSuccessIso: string | null;
  lastFailureIso: string | null;
  lastExecutionDurationMs: number;
  nextScheduledRunIso: string | null;
  consecutiveFailures: number;
  lastErrorDetails?: string;
  totalExecutions: number;
  totalSuccesses: number;
}

export class HealthTracker {
  private static instance: HealthTracker;
  private records: Map<CountryCode, ProviderHealthRecord> = new Map();
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): HealthTracker {
    if (!HealthTracker.instance) {
      HealthTracker.instance = new HealthTracker();
    }
    return HealthTracker.instance;
  }

  public register(countryCode: CountryCode, providerName: string, sourceUrl: string): void {
    const code = countryCode.toUpperCase();
    if (!this.records.has(code)) {
      this.records.set(code, {
        countryCode: code,
        providerName,
        sourceUrl,
        state: "Waiting",
        lastSuccessIso: null,
        lastFailureIso: null,
        lastExecutionDurationMs: 0,
        nextScheduledRunIso: null,
        consecutiveFailures: 0,
        totalExecutions: 0,
        totalSuccesses: 0,
      });
    }
  }

  public setRunning(countryCode: CountryCode): void {
    const code = countryCode.toUpperCase();
    const record = this.records.get(code);
    if (record) {
      record.state = "Running";
      record.totalExecutions++;
    }
  }

  public setCompleted(countryCode: CountryCode, durationMs: number, nextScheduledRunIso?: string): void {
    const code = countryCode.toUpperCase();
    const record = this.records.get(code);
    const nowIso = new Date().toISOString();
    if (record) {
      record.state = "Completed";
      record.lastSuccessIso = nowIso;
      record.lastExecutionDurationMs = durationMs;
      record.consecutiveFailures = 0;
      record.lastErrorDetails = undefined;
      record.totalSuccesses++;
      if (nextScheduledRunIso) record.nextScheduledRunIso = nextScheduledRunIso;
    }
  }

  public setFailed(countryCode: CountryCode, durationMs: number, errorMessage: string, nextScheduledRunIso?: string): void {
    const code = countryCode.toUpperCase();
    const record = this.records.get(code);
    const nowIso = new Date().toISOString();
    if (record) {
      record.state = "Failed";
      record.lastFailureIso = nowIso;
      record.lastExecutionDurationMs = durationMs;
      record.consecutiveFailures++;
      record.lastErrorDetails = errorMessage;
      if (nextScheduledRunIso) record.nextScheduledRunIso = nextScheduledRunIso;

      this.logger.warn(
        "HealthTracker",
        `[${code}] Marked as FAILED (Consecutive: ${record.consecutiveFailures}). Detail: ${errorMessage}`
      );
    }
  }

  public getHealthRecord(countryCode: CountryCode): ProviderHealthRecord | undefined {
    return this.records.get(countryCode.toUpperCase());
  }

  public getAllHealthRecords(): ProviderHealthRecord[] {
    return Array.from(this.records.values());
  }
}
