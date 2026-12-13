import { z } from 'zod';

export type WriteMode = 'create' | 'update';

// A create sends the client-generated ID; an update sends the version it was based on.
// Passed to each schema builder as its own argument, so each schema keeps one type.
export const createKey = { id: z.uuid() };
export const updateKey = { expectedVersion: z.int().positive() };

export const TEXT_MAX_LENGTH = 200;
export const NOTES_MAX_LENGTH = 2000;

export const requiredText = z.string().trim().min(1).max(TEXT_MAX_LENGTH);

// Blank text, spaces and empty lines included, becomes null.
export function optionalText(maxLength = TEXT_MAX_LENGTH) {
  return z
    .string()
    .trim()
    .max(maxLength)
    .nullable()
    .transform((value) => value || null);
}

// A create may omit the personal inventory fields; an update must send their current
// values, so that a missing field never clears a saved one.
export function omittableOnCreate<Schema extends z.ZodType>(
  mode: WriteMode,
  schema: Schema,
  fallback: z.output<Schema>
) {
  return mode === 'create' ? schema.default(fallback as never) : schema;
}
