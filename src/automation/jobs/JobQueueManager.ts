import { CountryCode } from "../types";
import { Logger } from "../logs/Logger";

export type JobStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";

export interface AutomationJob {
  id: string;
  countryCode: CountryCode;
  countryName: string;
  type: "SYNC_COUNTRY";
  scheduledAtIso: string;
  startedAtIso?: string;
  completedAtIso?: string;
  status: JobStatus;
  retryAttempt: number;
  maxRetries: number;
  lastErrorMessage?: string;
}

export class JobQueueManager {
  private static instance: JobQueueManager;
  private queue: AutomationJob[] = [];
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): JobQueueManager {
    if (!JobQueueManager.instance) {
      JobQueueManager.instance = new JobQueueManager();
    }
    return JobQueueManager.instance;
  }

  public enqueueJob(countryCode: CountryCode, countryName: string): AutomationJob {
    const job: AutomationJob = {
      id: `job_${countryCode.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      countryCode: countryCode.toUpperCase(),
      countryName,
      type: "SYNC_COUNTRY",
      scheduledAtIso: new Date().toISOString(),
      status: "PENDING",
      retryAttempt: 0,
      maxRetries: 3,
    };

    this.queue.push(job);
    this.logger.info("JobQueueManager", `Enqueued job ${job.id} for country: ${job.countryCode}`);
    return job;
  }

  public dequeuePendingJob(): AutomationJob | undefined {
    return this.queue.find((j) => j.status === "PENDING");
  }

  public updateJobStatus(jobId: string, status: JobStatus, errorDetails?: string): void {
    const job = this.queue.find((j) => j.id === jobId);
    if (job) {
      job.status = status;
      if (status === "RUNNING") job.startedAtIso = new Date().toISOString();
      if (status === "COMPLETED" || status === "FAILED") job.completedAtIso = new Date().toISOString();
      if (errorDetails) job.lastErrorMessage = errorDetails;
    }
  }

  public incrementJobRetry(jobId: string): number {
    const job = this.queue.find((j) => j.id === jobId);
    if (job) {
      job.retryAttempt++;
      return job.retryAttempt;
    }
    return 0;
  }

  public getPendingJobs(): AutomationJob[] {
    return this.queue.filter((j) => j.status === "PENDING");
  }

  public getAllJobs(): AutomationJob[] {
    return [...this.queue];
  }

  public clearQueue(): void {
    this.queue = [];
  }
}
