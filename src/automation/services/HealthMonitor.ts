import { ProviderStatus, CountryCode } from "../types";
import { Logger } from "../logs/Logger";

export class HealthMonitor {
  private static instance: HealthMonitor;
  private statuses: Map<CountryCode, ProviderStatus> = new Map();
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): HealthMonitor {
    if (!HealthMonitor.instance) {
      HealthMonitor.instance = new HealthMonitor();
    }
    return HealthMonitor.instance;
  }

  public registerProvider(countryCode: CountryCode, providerName: string, sourceUrl: string): void {
    const code = countryCode.toUpperCase();
    if (!this.statuses.has(code)) {
      this.statuses.set(code, {
        countryCode: code,
        providerName,
        sourceUrl,
        status: "ONLINE",
        lastCheckedIso: null,
        lastSuccessfulUpdateIso: null,
        nextScheduledCheckIso: null,
        consecutiveFailures: 0,
      });
    }
  }

  public recordSuccess(countryCode: CountryCode, nextCheckIso?: string): void {
    const code = countryCode.toUpperCase();
    const current = this.statuses.get(code);
    const nowIso = new Date().toISOString();

    if (current) {
      current.status = "ONLINE";
      current.lastCheckedIso = nowIso;
      current.lastSuccessfulUpdateIso = nowIso;
      current.consecutiveFailures = 0;
      current.lastErrorMessage = undefined;
      if (nextCheckIso) current.nextScheduledCheckIso = nextCheckIso;
      this.logger.info("HealthMonitor", `Provider ${code} recorded success.`);
    }
  }

  public recordFailure(countryCode: CountryCode, errorMessage: string, nextCheckIso?: string): void {
    const code = countryCode.toUpperCase();
    const current = this.statuses.get(code);
    const nowIso = new Date().toISOString();

    if (current) {
      current.lastCheckedIso = nowIso;
      current.consecutiveFailures += 1;
      current.lastErrorMessage = errorMessage;
      if (nextCheckIso) current.nextScheduledCheckIso = nextCheckIso;

      if (current.consecutiveFailures >= 3) {
        current.status = "OFFLINE";
      } else {
        current.status = "DEGRADED";
      }

      this.logger.warn("HealthMonitor", `Provider ${code} failure recorded (${current.consecutiveFailures} consecutive). Status: ${current.status}`);
    }
  }

  public getStatus(countryCode: CountryCode): ProviderStatus | null {
    return this.statuses.get(countryCode.toUpperCase()) || null;
  }

  public getAllStatuses(): ProviderStatus[] {
    return Array.from(this.statuses.values());
  }
}
