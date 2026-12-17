const unsafeBulkPatterns = [
  /^\s*1\s*=\s*1\s*$/i,
  /^\s*true\s*$/i,
  /^\s*pk_id\s*>\s*0\s*$/i,
  /^\s*pk_id\s+is\s+not\s+null\s*$/i,
];

export function assertTargetedWhere(where: string): void {
  if (!where.trim()) throw new Error("A non-empty where clause is required for a bulk mutation.");
  if (unsafeBulkPatterns.some((pattern) => pattern.test(where))) {
    throw new Error("The bulk mutation was blocked because its where clause appears to target every record.");
  }
}

export function assertConfirmed(confirmed: boolean | undefined, operation: string): void {
  if (confirmed !== true) {
    throw new Error(`${operation} requires confirmed=true after reviewing the target and impact.`);
  }
}
