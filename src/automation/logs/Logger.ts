export type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

export interface LogEntry {
  id: string;
  timestampIso: string;
  scope: string;
  level: LogLevel;
  message: string;
  metadata?: Record<string, any>;
}

export class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];
  private maxLogs: number = 500;

  private constructor() {}

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  public log(level: LogLevel, scope: string, message: string, metadata?: Record<string, any>): LogEntry {
    const entry: LogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestampIso: new Date().toISOString(),
      scope,
      level,
      message,
      metadata,
    };

    this.logs.unshift(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }

    const consoleOutput = `[${entry.timestampIso}] [${level}] [${scope}]: ${message}`;
    if (level === "ERROR") {
      console.error(consoleOutput, metadata || "");
    } else if (level === "WARN") {
      console.warn(consoleOutput, metadata || "");
    } else {
      console.log(consoleOutput);
    }

    return entry;
  }

  public info(scope: string, message: string, metadata?: Record<string, any>): LogEntry {
    return this.log("INFO", scope, message, metadata);
  }

  public warn(scope: string, message: string, metadata?: Record<string, any>): LogEntry {
    return this.log("WARN", scope, message, metadata);
  }

  public error(scope: string, message: string, metadata?: Record<string, any>): LogEntry {
    return this.log("ERROR", scope, message, metadata);
  }

  public debug(scope: string, message: string, metadata?: Record<string, any>): LogEntry {
    return this.log("DEBUG", scope, message, metadata);
  }

  public getRecentLogs(limit: number = 50, scopeFilter?: string): LogEntry[] {
    let filtered = this.logs;
    if (scopeFilter && scopeFilter !== "ALL") {
      filtered = filtered.filter((l) => l.scope.toUpperCase() === scopeFilter.toUpperCase());
    }
    return filtered.slice(0, limit);
  }

  public clearLogs(): void {
    this.logs = [];
  }
}
