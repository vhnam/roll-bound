import { z } from 'zod';

import { toIsoDate } from '@roll-bound/ui/lib/iso-date';

import { CONDITIONS } from '#/features/gear/common/constants/gear.constants';
import {
  parseFocalLength,
  parseMaxAperture,
} from '#/features/gear/common/lib/optics';

// The form rules a camera and a lens share. Each form holds text as typed; the
// api applies the same rules again (@roll-bound/contracts).

// The contract's limit for brand, model, nickname and serial numbers.
const TEXT_MAX_LENGTH = 200;
const tooLong = `Use ${TEXT_MAX_LENGTH} characters or fewer.`;
export const NOTES_MAX_LENGTH = 2000;

export const requiredText = (message: string) =>
  z.string().trim().min(1, message).max(TEXT_MAX_LENGTH, tooLong);
export const optionalText = z.string().max(TEXT_MAX_LENGTH, tooLong);

// Today in the browser's time zone, yyyy-mm-dd; read at each check.
const localToday = () => toIsoDate(new Date());

/** Condition, purchase and notes: the same fields on both forms. */
export const detailsFields = {
  serialNumber: optionalText,
  condition: z.enum(CONDITIONS).or(z.literal('')),
  // yyyy-mm-dd from the date picker, or ''. Checked against the photographer's own
  // today; the api allows a day more, for time zones ahead of UTC.
  purchaseDate: z
    .string()
    .refine((value) => value === '' || value <= localToday(), {
      message: "The purchase date can't be in the future.",
    }),
  purchaseAmount: z.string().trim().max(TEXT_MAX_LENGTH, tooLong),
  purchaseCurrency: z.string().trim().toUpperCase(),
  notes: z
    .string()
    .max(NOTES_MAX_LENGTH, `Use ${NOTES_MAX_LENGTH} characters or fewer.`),
};

export type DetailsFields = {
  [Key in keyof typeof detailsFields]: z.input<(typeof detailsFields)[Key]>;
};

/** A price needs both parts, or neither. */
export function checkPurchasePrice(
  values: { purchaseAmount: string; purchaseCurrency: string },
  context: z.RefinementCtx
) {
  const amount = values.purchaseAmount.trim();
  const currency = values.purchaseCurrency.trim();
  if (amount && !/^\d+(\.\d+)?$/.test(amount)) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseAmount'],
      message: 'Enter an amount such as 120 or 120.50.',
    });
  } else if (!amount && currency) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseAmount'],
      message: 'Enter the price, or clear the currency.',
    });
  }
  if (currency && !/^[A-Za-z]{3}$/.test(currency)) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseCurrency'],
      message: 'Enter a three-letter code such as USD.',
    });
  } else if (amount && !currency) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseCurrency'],
      message: 'Choose the currency.',
    });
  }
}

/** The fields of a standalone or built-in lens's optics and aperture markings. */
export type OpticsFields = {
  focalLength: string;
  maxAperture: string;
  apertures: number[];
};

export const focalLengthText = z
  .string()
  .min(1, 'Enter the focal length, such as 50 or 35-70.')
  .refine((text) => parseFocalLength(text) !== null, {
    message: 'Enter a focal length such as 50, or 35-70 for a zoom.',
  });

export const maxApertureText = z
  .string()
  .min(1, 'Enter the maximum aperture, such as 2 or 3.5-4.5.')
  .refine((text) => parseMaxAperture(text) !== null, {
    message: 'Enter an aperture such as 2.8, or 3.5-4.5 for a zoom.',
  });

/** The rules across the optics fields, once each is valid on its own. */
export function checkOpticsText(
  values: OpticsFields,
  context: z.RefinementCtx
) {
  const focal = parseFocalLength(values.focalLength);
  const aperture = parseMaxAperture(values.maxAperture);
  if (focal && focal.focalMaxMm < focal.focalMinMm) {
    context.addIssue({
      code: 'custom',
      path: ['focalLength'],
      message: 'Put the short end first, such as 35-70.',
    });
  }
  if (
    focal &&
    aperture?.maxApertureTele &&
    focal.focalMinMm === focal.focalMaxMm
  ) {
    context.addIssue({
      code: 'custom',
      path: ['maxAperture'],
      message: 'An aperture range needs a focal range, such as 35-70.',
    });
  }
  if (aperture) {
    const widest = Math.min(
      aperture.maxApertureWide,
      aperture.maxApertureTele ?? aperture.maxApertureWide
    );
    const tooWide = values.apertures.find((value) => value < widest);
    if (tooWide !== undefined) {
      context.addIssue({
        code: 'custom',
        path: ['apertures'],
        message: `f/${tooWide} is wider than the maximum aperture. Remove it, or press Reset.`,
      });
    }
  }
}

/** The contract's purchase fields for valid form values. */
export const toDetailsBody = (values: DetailsFields) => ({
  serialNumber: values.serialNumber.trim() || null,
  purchaseDate: values.purchaseDate || null,
  purchasePrice: values.purchaseAmount.trim()
    ? {
        amount: values.purchaseAmount.trim(),
        currency: values.purchaseCurrency.trim().toUpperCase(),
      }
    : null,
  condition: values.condition || null,
  notes: values.notes.trim() || null,
});

/** The form values of a saved item's purchase fields. */
export const toDetailsFields = (item: {
  serialNumber: string | null;
  condition: DetailsFields['condition'] | null;
  purchaseDate: string | null;
  purchasePrice: { amount: string; currency: string } | null;
  notes: string | null;
}): DetailsFields => ({
  serialNumber: item.serialNumber ?? '',
  condition: item.condition ?? '',
  purchaseDate: item.purchaseDate ?? '',
  purchaseAmount: item.purchasePrice?.amount ?? '',
  purchaseCurrency: item.purchasePrice?.currency ?? '',
  notes: item.notes ?? '',
});

/** "50" or "35-70": a saved focal length as the photographer would type it. */
export const focalLengthTextOf = (optics: {
  focalMinMm: number;
  focalMaxMm: number;
}) =>
  optics.focalMinMm === optics.focalMaxMm
    ? String(optics.focalMinMm)
    : `${optics.focalMinMm}-${optics.focalMaxMm}`;

/** "2" or "3.5-4.5": a saved maximum aperture as the photographer would type it. */
export const maxApertureTextOf = (optics: {
  maxApertureWide: number;
  maxApertureTele: number | null;
}) =>
  optics.maxApertureTele === null
    ? String(optics.maxApertureWide)
    : `${optics.maxApertureWide}-${optics.maxApertureTele}`;
