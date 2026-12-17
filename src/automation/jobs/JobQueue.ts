import { JobItem, CountryCode } from "../types";
import { Logger } from "../logs/Logger";

export class JobQueue {
  private static instance: JobQueue;
  private queue: JobItem[] = [];
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): JobQueue {
    if (!JobQueue.instance) {
      JobQueue.instance = new JobQueue();
    }
    return JobQueue.instance;
  }

  public enqueueSync(type: "SYNC_ALL" | "SYNC_COUNTRY", targetCountryCode?: CountryCode): JobItem {
    const job: JobItem = {
      id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type,
      targetCountryCode: targetCountryCode?.toUpperCase(),
      scheduledTimeIso: new Date().toISOString(),
      status: "PENDING",
      retryCount: 0,
    };

    this.queue.push(job);
    this.logger.info("JobQueue", `Enqueued job ${job.id} (${job.type} ${job.targetCountryCode || "GLOBAL"})`);
    return job;
  }

  public dequeue(): JobItem | undefined {
    return this.queue.shift();
  }

  public getPendingJobs(): JobItem[] {
    return this.queue.filter((j) => j.status === "PENDING");
  }

  public clearQueue(): void {
    this.queue = [];
  }
}
