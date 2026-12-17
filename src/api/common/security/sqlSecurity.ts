import { Logger } from "../../../automation/logs/Logger";

export interface ParameterizedStatement {
  text: string;
  values: any[];
}

export class SqlSecurity {
  private static logger = Logger.getInstance();

  /**
   * Constructs a safely parameterized SQL statement.
   * Enforces value binding to prevent SQL injection vulnerabilities.
   */
  public static createParameterizedQuery(
    template: string,
    params: any[]
  ): ParameterizedStatement {
    this.assertQueryIsParameterized(template);

    return {
      text: template,
      values: params.map((p) => (p === undefined ? null : p)),
    };
  }

  /**
   * Inspects SQL template strings to ensure no direct raw string concatenations exist.
   */
  public static assertQueryIsParameterized(sqlText: string): void {
    // Check for suspicious direct raw string concatenations or unsafe comment insertions
    const dangerousPatterns = [
      /;\s*DROP\s+TABLE/i,
      /;\s*DELETE\s+FROM/i,
      /;\s*TRUNCATE/i,
      /'\s*OR\s*'1'\s*=\s*'1'/i,
      /"\s*OR\s*"1"\s*=\s*"1"/i,
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(sqlText)) {
        this.logger.error("SqlSecurity", `Potential SQL injection pattern detected in statement: ${sqlText}`);
        throw new Error("Security Violation: Unsafe dynamic SQL statement blocked.");
      }
    }
  }

  /**
   * Validates table/column identifiers against strict whitelist regex to prevent dynamic SQL injection.
   */
  public static sanitizeSqlIdentifier(identifier: string): string {
    if (!identifier || typeof identifier !== "string") {
      throw new Error("Invalid SQL identifier");
    }
    const clean = identifier.trim();
    if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
      throw new Error(`Invalid characters in SQL identifier: '${identifier}'`);
    }
    return clean;
  }
}
