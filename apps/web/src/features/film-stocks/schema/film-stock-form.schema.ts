import type { FieldPath } from 'react-hook-form';
import { z } from 'zod';

import {
  COLOR_BALANCES,
  FILM_FORMAT_FAMILIES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_TYPES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
  getDefaultShootingIso,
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
    const match = /^(\d+)(?:-(\d+))?[A-Za-z]?$/.exec(value);
    if (!match) {
      context.addIssue({
        code: 'custom',
        message: 'filmStocks.isoFormat',
      });
      return;
    }
    const lowest = Number(match[1]);
    const highest = Number(match[2] ?? match[1]);
    if (lowest < 1 || highest > BOX_ISO_MAX) {
      context.addIssue({
        code: 'custom',
        message: 'filmStocks.isoRange',
      });
    }
    if (lowest > highest) {
      context.addIssue({
        code: 'custom',
        message: 'filmStocks.isoOrder',
      });
    }
  });

export const filmStockFormSchema = z.strictObject({
  brand: z
    .string()
    .trim()
    .min(1, 'filmStocks.brandRequired')
    .max(TEXT_MAX_LENGTH, 'filmStocks.max200'),
  name: z
    .string()
    .trim()
    .min(1, 'filmStocks.nameRequired')
    .max(TEXT_MAX_LENGTH, 'filmStocks.max200'),
  manufacturer: z.string().max(TEXT_MAX_LENGTH, 'filmStocks.max200'),
  originalStockId: z.string().uuid().or(z.literal('')),
  filmType: z.enum(FILM_TYPES).or(z.literal('')),
  formatFamily: z.enum(FILM_FORMAT_FAMILIES),
  boxIso: boxIsoText,
  formats: z.array(z.enum(STILL_FILM_FORMATS)),
  motionPictureFormats: z.array(z.enum(MOTION_PICTURE_FILM_FORMATS)),
  processRecommendations: z
    .array(
      z.strictObject({
        process: z
          .enum(FILM_PROCESSES)
          .or(z.literal(''))
          .refine(Boolean, 'filmStocks.chooseProcessError'),
        recommendedShootingIso: z
          .string()
          .trim()
          .refine(
            (value) => !value || /^\d+$/.test(value),
            'filmStocks.wholeIso'
          )
          .refine(
            (value) => !value || (Number(value) >= 1 && Number(value) <= 25600),
            'filmStocks.isoBetween'
          ),
      })
    )
    .superRefine((items, context) => {
      const seen = new Set<string>();
      items.forEach((item, index) => {
        if (item.process && seen.has(item.process)) {
          context.addIssue({
            code: 'custom',
            path: [index, 'process'],
            message: 'filmStocks.processOnce',
          });
        }
        if (item.process) seen.add(item.process);
      });
    }),
  colorBalance: z.enum(COLOR_BALANCES),
  productionStatus: z.enum(FILM_PRODUCTION_STATUSES),
  description: z.string().max(DESCRIPTION_MAX_LENGTH, 'filmStocks.max2000'),
  productWebsite: z
    .string()
    .trim()
    .max(WEBSITE_MAX_LENGTH, 'filmStocks.max500')
    .refine((value) => {
      if (!value) return true;
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, 'filmStocks.httpsAddress'),
});

export type FilmStockFormValues = z.input<typeof filmStockFormSchema>;

export const EMPTY_FILM_STOCK_FORM: FilmStockFormValues = {
  brand: '',
  name: '',
  manufacturer: '',
  originalStockId: '',
  filmType: 'colorNegative',
  formatFamily: 'still',
  boxIso: '',
  formats: [],
  motionPictureFormats: [],
  processRecommendations: [{ process: 'C-41', recommendedShootingIso: '' }],
  colorBalance: 'unspecified',
  productionStatus: 'unknown',
  description: '',
  productWebsite: '',
};

function parseBoxIso(value: string) {
  if (!value.trim()) return null;
  const match = /^(\d+)(?:-(\d+))?([A-Za-z]?)$/.exec(value.trim());
  if (!match) return null;
  return {
    min: Number(match[1]),
    max: Number(match[2] ?? match[1]),
    label: value.trim(),
  };
}

export function getRecommendedIsoFromBoxIso(value: string) {
  return getDefaultShootingIso(parseBoxIso(value));
}

export function toFilmStockFormValues(stock?: FilmStock): FilmStockFormValues {
  if (!stock) return EMPTY_FILM_STOCK_FORM;
  const { boxIso } = stock;
  return {
    brand: stock.brand,
    name: stock.name,
    manufacturer: stock.manufacturer ?? '',
    originalStockId: stock.originalStockId ?? '',
    filmType: stock.filmType ?? '',
    formatFamily: stock.formatFamily,
    boxIso: boxIso === null ? '' : boxIso.label,
    formats: [...stock.formats],
    motionPictureFormats: [...stock.motionPictureFormats],
    processRecommendations: stock.processRecommendations.map((item) => ({
      process: item.process,
      recommendedShootingIso:
        item.recommendedShootingIso === null
          ? ''
          : String(item.recommendedShootingIso),
    })),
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
    originalStockId: values.originalStockId || null,
    filmType: values.filmType || null,
    formatFamily: values.formatFamily,
    boxIso: parseBoxIso(values.boxIso),
    formats: values.formatFamily === 'still' ? values.formats : [],
    motionPictureFormats:
      values.formatFamily === 'motionPicture'
        ? values.motionPictureFormats
        : [],
    processRecommendations: values.processRecommendations.flatMap((item) =>
      item.process
        ? [
            {
              process: item.process,
              recommendedShootingIso: item.recommendedShootingIso
                ? Number(item.recommendedShootingIso)
                : null,
            },
          ]
        : []
    ),
    colorBalance: values.colorBalance,
    productionStatus: values.productionStatus,
    description: values.description || null,
    productWebsite: values.productWebsite || null,
  });
}

// The api's reason is English: the field shows this translated message instead.
const REFUSED = 'saveMessages.fieldRefused';

export function filmStockFieldErrors(
  fields: Record<string, string> | undefined
) {
  return Object.keys(fields ?? {}).flatMap((field) => {
    const formField = field.startsWith('boxIso.') ? 'boxIso' : field;
    if (formField in EMPTY_FILM_STOCK_FORM) {
      return [
        { field: formField as keyof FilmStockFormValues, reason: REFUSED },
      ];
    }
    if (
      /^processRecommendations\.\d+\.(process|recommendedShootingIso)$/.test(
        field
      )
    ) {
      return [
        { field: field as FieldPath<FilmStockFormValues>, reason: REFUSED },
      ];
    }
    return [];
  });
}
