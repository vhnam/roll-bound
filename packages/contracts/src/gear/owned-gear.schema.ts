import { z } from 'zod';

import { CONDITIONS, OWNERSHIPS } from './gear.constants';

export type WriteMode = 'create' | 'update';

// A create sends the client-generated ID; an update sends the version it was based on.
// Passed to each schema builder as its own argument, so each schema keeps one type.
export const createKey = { id: z.uuid() };
export const updateKey = { expectedVersion: z.int().positive() };

const TEXT_MAX_LENGTH = 200;
const NOTES_MAX_LENGTH = 2000;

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

// The ISO 4217 codes the runtime knows, the same list the web's currency picker offers.
const CURRENCIES = new Set(Intl.supportedValuesOf('currency'));

const purchasePrice = z.strictObject({
  amount: z
    .string()
    .max(TEXT_MAX_LENGTH)
    .regex(/^\d+(\.\d+)?$/, 'Enter an amount such as 120 or 120.50.'),
  currency: z
    .string()
    .refine(
      (code) => CURRENCIES.has(code),
      'Enter a three-letter currency code such as EUR.'
    ),
});

// The latest purchase date the api accepts: tomorrow in UTC. Where the day starts
// first (UTC+14), the photographer's today is at most UTC's tomorrow.
const latestPurchaseDate = () =>
  new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const purchaseDate = z.iso
  .date()
  .refine((value) => value <= latestPurchaseDate(), {
    message: "The purchase date can't be in the future.",
  });

// The fields a camera and a standalone lens share.
export function ownedGearFields(mode: WriteMode) {
  return {
    brand: requiredText,
    model: requiredText,
    nickname: optionalText(),
    serialNumber: omittableOnCreate(mode, optionalText(), null),
    ownership: omittableOnCreate(mode, z.enum(OWNERSHIPS), 'owned'),
    favorite: omittableOnCreate(mode, z.boolean(), false),
    purchaseDate: omittableOnCreate(mode, purchaseDate.nullable(), null),
    purchasePrice: omittableOnCreate(mode, purchasePrice.nullable(), null),
    condition: omittableOnCreate(mode, z.enum(CONDITIONS).nullable(), null),
    // The Markdown text that the notes editor writes. Stored as text, never parsed.
    notes: omittableOnCreate(mode, optionalText(NOTES_MAX_LENGTH), null),
  };
}
