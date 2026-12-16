import { DrizzleQueryError } from 'drizzle-orm';

/** Postgres' code for a unique violation. */
export const UNIQUE_VIOLATION = '23505';

/** The constraint a write broke, when it was a unique violation; otherwise undefined. */
export function uniqueViolation(error: unknown) {
  if (!(error instanceof DrizzleQueryError)) return undefined;
  const cause = error.cause as
    | { code?: string; constraint?: string }
    | undefined;
  return cause?.code === UNIQUE_VIOLATION
    ? { constraint: cause.constraint }
    : undefined;
}

export const isUniqueViolation = (error: unknown) =>
  uniqueViolation(error) !== undefined;
