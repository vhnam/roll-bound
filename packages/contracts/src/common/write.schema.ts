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

type UrlConstructor = new (input: string) => { protocol: string };

const HTTPS_MESSAGE = 'Enter an HTTPS address.';

// The URL parser drops tabs and line breaks inside an address; the database refuses them.
// oxlint-disable-next-line no-control-regex -- control characters are what it finds.
const WHITESPACE_OR_CONTROL = /[\s\u0000-\u001f\u007f]/;

function isHttpsUrl(value: string) {
  if (WHITESPACE_OR_CONTROL.test(value)) return false;
  try {
    const Url = (globalThis as typeof globalThis & { URL: UrlConstructor }).URL;
    return new Url(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function httpsUrl(maxLength = 500) {
  return z.string().trim().max(maxLength).refine(isHttpsUrl, HTTPS_MESSAGE);
}

// Blank becomes null, as in optionalText.
export function optionalHttpsUrl(maxLength = 500) {
  return optionalText(maxLength).refine(
    (value) => value === null || isHttpsUrl(value),
    HTTPS_MESSAGE
  );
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
