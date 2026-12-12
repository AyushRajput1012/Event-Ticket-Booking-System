/** Helpers for recognising PostgreSQL errors (also when wrapped by Drizzle). */

const PG_UNIQUE_VIOLATION = '23505';

function pgErrorCode(error: unknown): string | undefined {
  const err = error as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = err?.code ?? err?.cause?.code;
  return typeof code === 'string' ? code : undefined;
}

/** True when the error was caused by a UNIQUE constraint (duplicate value). */
export function isUniqueViolation(error: unknown): boolean {
  return pgErrorCode(error) === PG_UNIQUE_VIOLATION;
}
