import { sql } from 'drizzle-orm';

// A literal text[] of a contracts value list, for CHECK constraints.
export function textArray(values: readonly string[]) {
  const literals = values.map((value) => `'${value.replaceAll("'", "''")}'`);
  return sql.raw(`array[${literals.join(', ')}]::text[]`);
}
