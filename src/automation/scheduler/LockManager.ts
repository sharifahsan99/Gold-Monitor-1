import { Logger } from "../logs/Logger";

export class LockManager {
  private static instance: LockManager;
  private isLocked: boolean = false;
  private currentLockOwner: string | null = null;
  private lockAcquiredAtMs: number = 0;
  private lockTimeoutMs: number = 300000; // 5 minute auto-release safety timeout
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): LockManager {
    if (!LockManager.instance) {
      LockManager.instance = new LockManager();
    }
    return LockManager.instance;
  }

  public acquireLock(ownerId: string): boolean {
    const now = Date.now();

    // Auto-release stale lock if expired
    if (this.isLocked && now - this.lockAcquiredAtMs > this.lockTimeoutMs) {
      this.logger.warn("LockManager", `Stale lock held by ${this.currentLockOwner} timed out. Auto-releasing.`);
      this.releaseLock(this.currentLockOwner || "");
    }

    if (this.isLocked) {
      this.logger.warn("LockManager", `Lock acquisition failed for ${ownerId}. Currently locked by ${this.currentLockOwner}`);
      return false;
    }

    this.isLocked = true;
    this.currentLockOwner = ownerId;
    this.lockAcquiredAtMs = now;
    this.logger.info("LockManager", `Execution lock acquired by ${ownerId}`);
    return true;
  }

  public releaseLock(ownerId: string): void {
    if (this.currentLockOwner === ownerId || ownerId === "") {
      this.isLocked = false;
      this.currentLockOwner = null;
      this.lockAcquiredAtMs = 0;
      this.logger.info("LockManager", `Execution lock released by ${ownerId}`);
    }
  }

  public isSchedulerLocked(): boolean {
    return this.isLocked;
  }

  public getLockOwner(): string | null {
    return this.currentLockOwner;
  }
}
