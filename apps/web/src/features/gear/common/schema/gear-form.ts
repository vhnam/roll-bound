import { z } from 'zod';

import { toIsoDate } from '@roll-bound/ui/lib/date';

import { CONDITIONS } from '#/features/gear/common/constants/gear.constants';
import {
  parseFocalLength,
  parseMaxAperture,
} from '#/features/gear/common/lib/optics';

import {
  NOTES_MAX_LENGTH,
  optionalText,
  requiredText,
  TEXT_MAX_LENGTH,
  TOO_LONG,
} from '#/shared/schema/text-form.schema';

// The form rules a camera and a lens share. Each form holds text as typed; the
// api applies the same rules again (@roll-bound/contracts).

export { NOTES_MAX_LENGTH, optionalText, requiredText };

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
      message: 'gear.validation.purchaseDateFuture',
    }),
  purchaseAmount: z.string().trim().max(TEXT_MAX_LENGTH, TOO_LONG),
  purchaseCurrency: z.string().trim().toUpperCase(),
  notes: z.string().max(NOTES_MAX_LENGTH, 'validation.notesMax'),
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
      message: 'gear.validation.amountFormat',
    });
  } else if (!amount && currency) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseAmount'],
      message: 'gear.validation.priceNeeded',
    });
  }
  if (currency && !/^[A-Za-z]{3}$/.test(currency)) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseCurrency'],
      message: 'gear.validation.currencyFormat',
    });
  } else if (amount && !currency) {
    context.addIssue({
      code: 'custom',
      path: ['purchaseCurrency'],
      message: 'gear.validation.currencyNeeded',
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
  .min(1, 'gear.validation.focalRequired')
  .refine((text) => parseFocalLength(text) !== null, {
    message: 'gear.validation.focalInvalid',
  });

export const maxApertureText = z
  .string()
  .min(1, 'gear.validation.apertureRequired')
  .refine((text) => parseMaxAperture(text) !== null, {
    message: 'gear.validation.apertureInvalid',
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
      message: 'gear.validation.focalOrder',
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
      message: 'gear.validation.apertureNeedsZoom',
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
        // Carries its number after a colon (useFieldMessage).
        message: `gear.validation.apertureTooWide:${tooWide}`,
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
