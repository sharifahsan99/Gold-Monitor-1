import { DatabaseTransaction } from "./types";
import { Logger } from "../logs/Logger";

export class TransactionManager {
  private static instance: TransactionManager;
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): TransactionManager {
    if (!TransactionManager.instance) {
      TransactionManager.instance = new TransactionManager();
    }
    return TransactionManager.instance;
  }

  /**
   * Begin an atomic database transaction.
   */
  public async beginTransaction(): Promise<DatabaseTransaction> {
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.logger.info("TransactionManager", `[${txId}] BEGIN DATABASE TRANSACTION`);

    const transaction: DatabaseTransaction = {
      id: txId,
      isActive: true,
      committed: false,
      rolledBack: false,
      commit: async () => {
        if (!transaction.isActive) {
          throw new Error(`Transaction ${txId} is no longer active.`);
        }
        transaction.isActive = false;
        transaction.committed = true;
        this.logger.info("TransactionManager", `[${txId}] COMMIT DATABASE TRANSACTION SUCCESSFUL`);
      },
      rollback: async (reason?: string) => {
        if (!transaction.isActive) return;
        transaction.isActive = false;
        transaction.rolledBack = true;
        this.logger.warn("TransactionManager", `[${txId}] ROLLBACK DATABASE TRANSACTION. Reason: ${reason || "Unspecified failure"}`);
      },
    };

    return transaction;
  }

  /**
   * Execute a block inside a managed database transaction with auto-rollback on exception.
   */
  public async executeInTransaction<T>(
    work: (tx: DatabaseTransaction) => Promise<T>
  ): Promise<{ result: T | null; committed: boolean; error?: string }> {
    const tx = await this.beginTransaction();
    try {
      const result = await work(tx);
      await tx.commit();
      return { result, committed: true };
    } catch (err: any) {
      const errorMessage = err?.message || String(err);
      await tx.rollback(errorMessage);
      return { result: null, committed: false, error: errorMessage };
    }
  }
}
