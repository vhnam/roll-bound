import { z } from 'zod';

import {
  COLOR_BALANCES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_SIZES,
  FILM_TYPES,
  filmStockFieldsSchema,
  type FilmStock,
} from '@roll-bound/contracts';

const BOX_ISO_MAX = 25600;
const TEXT_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 2000;
const WEBSITE_MAX_LENGTH = 500;

const boxIsoText = z
  .string()
  .trim()
  .superRefine((value, context) => {
    if (!value) return;
    const match = /^(\d+)(?:-(\d+))?$/.exec(value);
    if (!match) {
      context.addIssue({
        code: 'custom',
        message: 'Enter one ISO value or a range such as 100-400.',
      });
      return;
    }
    const lowest = Number(match[1]);
    const highest = Number(match[2] ?? match[1]);
    if (lowest < 1 || highest > BOX_ISO_MAX) {
      context.addIssue({
        code: 'custom',
        message: `Use whole numbers from 1 to ${BOX_ISO_MAX.toLocaleString('en')}.`,
      });
    }
    if (lowest > highest) {
      context.addIssue({
        code: 'custom',
        message: 'The highest ISO must not be lower than the lowest ISO.',
      });
    }
  });

export const filmStockFormSchema = z.strictObject({
  brand: z
    .string()
    .trim()
    .min(1, 'Enter the brand.')
    .max(TEXT_MAX_LENGTH, 'Use 200 characters or fewer.'),
  name: z
    .string()
    .trim()
    .min(1, 'Enter the name.')
    .max(TEXT_MAX_LENGTH, 'Use 200 characters or fewer.'),
  manufacturer: z.string().max(TEXT_MAX_LENGTH, 'Use 200 characters or fewer.'),
  filmType: z.enum(FILM_TYPES).or(z.literal('')),
  boxIso: boxIsoText,
  formats: z.array(z.enum(FILM_SIZES)),
  process: z.enum(FILM_PROCESSES).or(z.literal('')),
  colorBalance: z.enum(COLOR_BALANCES),
  productionStatus: z.enum(FILM_PRODUCTION_STATUSES),
  description: z
    .string()
    .max(DESCRIPTION_MAX_LENGTH, 'Use 2,000 characters or fewer.'),
  productWebsite: z
    .string()
    .trim()
    .max(WEBSITE_MAX_LENGTH, 'Use 500 characters or fewer.')
    .refine((value) => {
      if (!value) return true;
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, 'Enter an HTTPS address.'),
});

export type FilmStockFormValues = z.input<typeof filmStockFormSchema>;

export const EMPTY_FILM_STOCK_FORM: FilmStockFormValues = {
  brand: '',
  name: '',
  manufacturer: '',
  filmType: '',
  boxIso: '',
  formats: [],
  process: '',
  colorBalance: 'unspecified',
  productionStatus: 'unknown',
  description: '',
  productWebsite: '',
};

function parseBoxIso(value: string) {
  if (!value.trim()) return null;
  const match = /^(\d+)(?:-(\d+))?$/.exec(value.trim());
  if (!match) return null;
  return { min: Number(match[1]), max: Number(match[2] ?? match[1]) };
}

export function toFilmStockFormValues(stock?: FilmStock): FilmStockFormValues {
  if (!stock) return EMPTY_FILM_STOCK_FORM;
  const { boxIso } = stock;
  return {
    brand: stock.brand,
    name: stock.name,
    manufacturer: stock.manufacturer ?? '',
    filmType: stock.filmType ?? '',
    boxIso:
      boxIso === null
        ? ''
        : boxIso.min === boxIso.max
          ? String(boxIso.min)
          : `${boxIso.min}-${boxIso.max}`,
    formats: [...stock.formats],
    process: stock.process ?? '',
    colorBalance: stock.colorBalance,
    productionStatus: stock.productionStatus,
    description: stock.description ?? '',
    productWebsite: stock.productWebsite ?? '',
  };
}

export function toFilmStockFields(values: FilmStockFormValues) {
  return filmStockFieldsSchema.parse({
    brand: values.brand,
    name: values.name,
    manufacturer: values.manufacturer || null,
    filmType: values.filmType || null,
    boxIso: parseBoxIso(values.boxIso),
    formats: values.formats,
    process: values.process || null,
    colorBalance: values.colorBalance,
    productionStatus: values.productionStatus,
    description: values.description || null,
    productWebsite: values.productWebsite || null,
  });
}

export function filmStockFieldErrors(
  fields: Record<string, string> | undefined
) {
  return Object.entries(fields ?? {}).flatMap(([field, reason]) => {
    const formField = field.startsWith('boxIso.') ? 'boxIso' : field;
    return formField in EMPTY_FILM_STOCK_FORM
      ? [{ field: formField as keyof FilmStockFormValues, reason }]
      : [];
  });
}
