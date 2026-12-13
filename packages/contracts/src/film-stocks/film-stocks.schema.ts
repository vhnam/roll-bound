import { z } from 'zod';

import {
  COLOR_BALANCES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_SIZES,
  FILM_STOCK_STATUSES,
  FILM_TYPES,
} from '../common/film-stocks.constants';
import {
  NOTES_MAX_LENGTH,
  optionalText,
  requiredText,
} from '../common/write.schema';

const boxIso = z
  .strictObject({
    min: z.int().min(1).max(25600),
    max: z.int().min(1).max(25600),
  })
  .nullable()
  .default(null);

type UrlConstructor = new (input: string) => { protocol: string };

const writableFields = {
  brand: requiredText,
  name: requiredText,
  manufacturer: optionalText().default(null),
  filmType: z.enum(FILM_TYPES).nullable().default(null),
  boxIso,
  formats: z.array(z.enum(FILM_SIZES)).default([]),
  process: z.enum(FILM_PROCESSES).nullable().default(null),
  colorBalance: z.enum(COLOR_BALANCES).default('unspecified'),
  productionStatus: z.enum(FILM_PRODUCTION_STATUSES).default('unknown'),
  description: optionalText(NOTES_MAX_LENGTH).default(null),
  productWebsite: optionalText(500)
    .refine((value) => {
      if (value === null) return true;
      try {
        const Url = (globalThis as typeof globalThis & { URL: UrlConstructor })
          .URL;
        return new Url(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, 'Enter an HTTPS address.')
    .default(null),
};

function checkBoxIso(
  stock: { boxIso: { min: number; max: number } | null },
  context: z.RefinementCtx
) {
  if (stock.boxIso !== null && stock.boxIso.min > stock.boxIso.max) {
    context.addIssue({
      code: 'custom',
      path: ['boxIso', 'max'],
      message: 'The highest Box ISO must not be lower than the lowest Box ISO.',
    });
  }
}

export const filmStockFieldsSchema = z
  .strictObject(writableFields)
  .superRefine(checkBoxIso);

export const createFilmStockSchema = z
  .strictObject({ id: z.uuid(), ...writableFields })
  .superRefine(checkBoxIso);

export const updateFilmStockSchema = z
  .strictObject({
    ...writableFields,
    status: z.enum(FILM_STOCK_STATUSES),
    expectedVersion: z.int().positive(),
  })
  .superRefine(checkBoxIso);

export const filmStockSchema = z
  .strictObject({
    ...writableFields,
    id: z.uuid(),
    scope: z.enum(['public', 'personal']),
    status: z.enum(FILM_STOCK_STATUSES),
    version: z.int().positive(),
  })
  .superRefine(checkBoxIso);

export type FilmStockFields = z.output<typeof filmStockFieldsSchema>;
export type CreateFilmStock = z.output<typeof createFilmStockSchema>;
export type CreateFilmStockBody = z.input<typeof createFilmStockSchema>;
export type UpdateFilmStock = z.output<typeof updateFilmStockSchema>;
export type UpdateFilmStockBody = z.input<typeof updateFilmStockSchema>;
export type FilmStock = z.output<typeof filmStockSchema>;

export function getDefaultShootingIso(
  boxIso: FilmStockFields['boxIso']
): number | null {
  if (boxIso === null) return null;
  return Math.round(Math.sqrt(boxIso.min * boxIso.max));
}
