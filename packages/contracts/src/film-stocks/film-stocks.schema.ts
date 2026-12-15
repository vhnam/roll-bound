import { z } from 'zod';

import {
  COLOR_BALANCES,
  FILM_FORMAT_FAMILIES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_STOCK_STATUSES,
  FILM_TYPES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '#/common/film-stocks.constants';
import {
  NOTES_MAX_LENGTH,
  optionalText,
  requiredText,
} from '#/common/write.schema';

const boxIso = z
  .strictObject({
    min: z.int().min(1).max(25600),
    max: z.int().min(1).max(25600),
    label: z.string().trim().min(1).max(32).optional(),
  })
  .nullable()
  .transform((value) =>
    value === null
      ? null
      : {
          ...value,
          label:
            value.label ??
            (value.min === value.max
              ? String(value.min)
              : `${value.min}-${value.max}`),
        }
  )
  .default(null);

const processRecommendation = z.strictObject({
  process: z.enum(FILM_PROCESSES),
  recommendedShootingIso: z.int().min(1).max(25600).nullable().default(null),
});

type UrlConstructor = new (input: string) => { protocol: string };

const writableFields = {
  brand: requiredText,
  name: requiredText,
  manufacturer: optionalText().default(null),
  originalStockId: z.uuid().nullable().default(null),
  filmType: z.enum(FILM_TYPES).nullable().default(null),
  formatFamily: z.enum(FILM_FORMAT_FAMILIES).default('still'),
  boxIso,
  formats: z.array(z.enum(STILL_FILM_FORMATS)).default([]),
  motionPictureFormats: z
    .array(z.enum(MOTION_PICTURE_FILM_FORMATS))
    .default([]),
  processRecommendations: z.array(processRecommendation).default([]),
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

function checkFormatFamily(
  stock: {
    formatFamily: (typeof FILM_FORMAT_FAMILIES)[number];
    formats: string[];
    motionPictureFormats: string[];
  },
  context: z.RefinementCtx
) {
  const hasWrongFamilyFormats =
    (stock.formatFamily === 'still' && stock.motionPictureFormats.length > 0) ||
    (stock.formatFamily === 'motionPicture' && stock.formats.length > 0);
  if (hasWrongFamilyFormats) {
    context.addIssue({
      code: 'custom',
      path: [
        stock.formatFamily === 'still' ? 'motionPictureFormats' : 'formats',
      ],
      message: 'Choose formats from the selected family only.',
    });
  }
}

function checkBoxIso(
  stock: {
    boxIso: { min: number; max: number; label: string } | null;
    processRecommendations: {
      process: (typeof FILM_PROCESSES)[number];
      recommendedShootingIso: number | null;
    }[];
  },
  context: z.RefinementCtx
) {
  if (stock.boxIso !== null && stock.boxIso.min > stock.boxIso.max) {
    context.addIssue({
      code: 'custom',
      path: ['boxIso', 'max'],
      message: 'The highest Box ISO must not be lower than the lowest Box ISO.',
    });
  }
  if (stock.boxIso !== null) {
    const match = /^(\d+)(?:-(\d+))?[A-Za-z]?$/.exec(stock.boxIso.label);
    if (
      !match ||
      Number(match[1]) !== stock.boxIso.min ||
      Number(match[2] ?? match[1]) !== stock.boxIso.max
    ) {
      context.addIssue({
        code: 'custom',
        path: ['boxIso', 'label'],
        message: 'The printed Box ISO label must match its numeric value.',
      });
    }
  }
  const processes = new Set<string>();
  stock.processRecommendations.forEach((item, index) => {
    if (processes.has(item.process)) {
      context.addIssue({
        code: 'custom',
        path: ['processRecommendations', index, 'process'],
        message: 'Each process can have one recommendation.',
      });
    }
    processes.add(item.process);
  });
}

export const filmStockFieldsSchema = z
  .strictObject(writableFields)
  .superRefine(checkBoxIso)
  .superRefine(checkFormatFamily);

export const createFilmStockSchema = z
  .strictObject({ id: z.uuid(), ...writableFields })
  .superRefine(checkBoxIso)
  .superRefine(checkFormatFamily);

export const updateFilmStockSchema = z
  .strictObject({
    ...writableFields,
    status: z.enum(FILM_STOCK_STATUSES),
    expectedVersion: z.int().positive(),
  })
  .superRefine(checkBoxIso)
  .superRefine(checkFormatFamily);

export const filmStockSchema = z
  .strictObject({
    ...writableFields,
    originalStock: z
      .strictObject({
        id: z.uuid(),
        brand: requiredText,
        name: requiredText,
      })
      .nullable()
      .default(null),
    id: z.uuid(),
    scope: z.enum(['public', 'personal']),
    status: z.enum(FILM_STOCK_STATUSES),
    version: z.int().positive(),
  })
  .superRefine(checkBoxIso);

/** An administrator's catalog row: the only response that counts rolls across accounts. */
export const adminFilmStockSchema = filmStockSchema.safeExtend({
  rollCount: z.int().nonnegative(),
});

export type AdminFilmStock = z.output<typeof adminFilmStockSchema>;

export type FilmStockFields = z.output<typeof filmStockFieldsSchema>;
export type CreateFilmStock = z.output<typeof createFilmStockSchema>;
export type CreateFilmStockBody = z.input<typeof createFilmStockSchema>;
export type UpdateFilmStock = z.output<typeof updateFilmStockSchema>;
export type UpdateFilmStockBody = z.input<typeof updateFilmStockSchema>;
export type FilmStock = z.output<typeof filmStockSchema>;

export function getDefaultShootingIso(
  boxIso: { min: number; max: number } | null,
  process?: (typeof FILM_PROCESSES)[number] | null,
  processRecommendations: FilmStockFields['processRecommendations'] = []
): number | null {
  if (process) {
    const recommendation = processRecommendations.find(
      (item) => item.process === process
    );
    if (recommendation?.recommendedShootingIso) {
      return recommendation.recommendedShootingIso;
    }
  }
  if (boxIso === null) return null;
  return Math.round(Math.sqrt(boxIso.min * boxIso.max));
}
