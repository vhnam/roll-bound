import { z } from 'zod';

import { FIELD_REASONS } from './field-reasons';
import { TEXT_MAX_LENGTH } from './write.schema';

// The ISO 4217 codes the runtime knows, the same list the web's currency picker offers.
const CURRENCIES = new Set(Intl.supportedValuesOf('currency'));

export const purchasePriceSchema = z.strictObject({
  amount: z
    .string()
    .max(TEXT_MAX_LENGTH)
    .regex(/^\d+(\.\d+)?$/, FIELD_REASONS.amountFormat),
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

export const purchaseDateSchema = z.iso
  .date()
  .refine((value) => value <= latestPurchaseDate(), {
    message: FIELD_REASONS.purchaseDateFuture,
  });
