import { z } from 'zod';

import {
  CONDITIONS,
  parseFocalLength,
  parseMaxAperture,
} from '@/features/gear/common';
import { OTHER_MOUNT } from '@/features/gear/lenses/constants/lenses.constants';
import {
  presetSettingsOf,
  STOP_SPACINGS,
} from '@/features/gear/lenses/lib/aperture-markings';
import type { CreateLensBody, Lens } from '@/features/gear/lenses/queries';
import { toIsoDate } from '@roll-bound/ui/lib/iso-date';

// The contract's limit for brand, model, nickname and serial number.
const TEXT_MAX_LENGTH = 200;
const tooLong = `Use ${TEXT_MAX_LENGTH} characters or fewer.`;
export const NOTES_MAX_LENGTH = 2000;

const required = (message: string) =>
  z.string().trim().min(1, message).max(TEXT_MAX_LENGTH, tooLong);
const optional = z.string().max(TEXT_MAX_LENGTH, tooLong);

// Today in the browser's time zone, yyyy-mm-dd; read at each check.
const localToday = () => toIsoDate(new Date());

// The form holds text as typed; toCreateLensBody turns it into the contract's values.
// The api applies the same rules again (createLensSchema).
export const lensFormSchema = z
  .object({
    brand: required('Enter the brand.'),
    model: required('Enter the model.'),
    nickname: optional,
    focalLength: z
      .string()
      .min(1, 'Enter the focal length, such as 50 or 35-70.')
      .refine((text) => parseFocalLength(text) !== null, {
        message: 'Enter a focal length such as 50, or 35-70 for a zoom.',
      }),
    maxAperture: z
      .string()
      .min(1, 'Enter the maximum aperture, such as 2 or 3.5-4.5.')
      .refine((text) => parseMaxAperture(text) !== null, {
        message: 'Enter an aperture such as 2.8, or 3.5-4.5 for a zoom.',
      }),
    // A mount ID or OTHER_MOUNT; empty until one is chosen.
    mountId: z.string().min(1, 'Choose a mount, or Other.'),
    serialNumber: optional,
    // The smallest aperture as typed by the select ('' until chosen), the spacing and
    // the recorded markings: the preset plus any the photographer added.
    smallestAperture: z.string(),
    stopSpacing: z.enum(STOP_SPACINGS),
    apertures: z.array(z.number()),
    condition: z.enum(CONDITIONS).or(z.literal('')),
    // yyyy-mm-dd from the date picker, or ''. Checked against the photographer's own
    // today; the api allows a day more, for time zones ahead of UTC.
    purchaseDate: z
      .string()
      .refine((value) => value === '' || value <= localToday(), {
        message: "The purchase date can't be in the future.",
      }),
    purchaseAmount: z.string().trim(),
    purchaseCurrency: z.string().trim().toUpperCase(),
    notes: z
      .string()
      .max(NOTES_MAX_LENGTH, `Use ${NOTES_MAX_LENGTH} characters or fewer.`),
    previouslyOwned: z.boolean(),
  })
  .superRefine((values, context) => {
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

    // A price needs both parts, or neither.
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
        message: 'Enter the amount, or clear the currency.',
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
        message: 'Enter the currency, such as USD.',
      });
    }
  });

export type LensFormValues = z.input<typeof lensFormSchema>;
export type LensFormField = keyof LensFormValues;

export const EMPTY_LENS_FORM: LensFormValues = {
  brand: '',
  model: '',
  nickname: '',
  focalLength: '',
  maxAperture: '',
  mountId: '',
  serialNumber: '',
  smallestAperture: '',
  stopSpacing: 'full',
  apertures: [],
  condition: '',
  purchaseDate: '',
  purchaseAmount: '',
  purchaseCurrency: '',
  notes: '',
  previouslyOwned: false,
};

/** The create body for valid form values; `id` is the draft's client-generated ID. */
// `satisfies`, not a return type: the concrete type also fits a Lens, for Edit.
export function toCreateLensBody(id: string, values: LensFormValues) {
  return {
    id,
    brand: values.brand.trim(),
    model: values.model.trim(),
    nickname: values.nickname.trim() || null,
    serialNumber: values.serialNumber.trim() || null,
    mountId: values.mountId === OTHER_MOUNT ? null : values.mountId,
    ...parseFocalLength(values.focalLength)!,
    ...parseMaxAperture(values.maxAperture)!,
    ownership: values.previouslyOwned ? 'previouslyOwned' : 'owned',
    apertures: values.apertures,
    favorite: false,
    purchaseDate: values.purchaseDate || null,
    purchasePrice: values.purchaseAmount.trim()
      ? {
          amount: values.purchaseAmount.trim(),
          currency: values.purchaseCurrency.trim().toUpperCase(),
        }
      : null,
    condition: values.condition || null,
    notes: values.notes.trim() || null,
  } satisfies CreateLensBody;
}

/** The form values of a saved lens, as the photographer would type them. */
export function toLensFormValues(lens: Lens): LensFormValues {
  const widest = Math.min(
    lens.maxApertureWide,
    lens.maxApertureTele ?? lens.maxApertureWide
  );
  return {
    brand: lens.brand,
    model: lens.model,
    nickname: lens.nickname ?? '',
    focalLength:
      lens.focalMinMm === lens.focalMaxMm
        ? String(lens.focalMinMm)
        : `${lens.focalMinMm}-${lens.focalMaxMm}`,
    maxAperture:
      lens.maxApertureTele === null
        ? String(lens.maxApertureWide)
        : `${lens.maxApertureWide}-${lens.maxApertureTele}`,
    mountId: lens.mountId ?? OTHER_MOUNT,
    serialNumber: lens.serialNumber ?? '',
    ...presetSettingsOf(lens.apertures, widest),
    apertures: lens.apertures,
    condition: lens.condition ?? '',
    purchaseDate: lens.purchaseDate ?? '',
    purchaseAmount: lens.purchasePrice?.amount ?? '',
    purchaseCurrency: lens.purchasePrice?.currency ?? '',
    notes: lens.notes ?? '',
    previouslyOwned: lens.ownership === 'previouslyOwned',
  };
}

// The api reports errors by contract field; each belongs to one form field.
const FORM_FIELD_OF: Record<string, LensFormField> = {
  brand: 'brand',
  model: 'model',
  nickname: 'nickname',
  serialNumber: 'serialNumber',
  mountId: 'mountId',
  focalMinMm: 'focalLength',
  focalMaxMm: 'focalLength',
  maxApertureWide: 'maxAperture',
  maxApertureTele: 'maxAperture',
  apertures: 'apertures',
  condition: 'condition',
  purchaseDate: 'purchaseDate',
  purchasePrice: 'purchaseAmount',
  'purchasePrice.currency': 'purchaseCurrency',
  notes: 'notes',
};

export const formFieldOf = (contractField: string): LensFormField | undefined =>
  FORM_FIELD_OF[contractField] ?? FORM_FIELD_OF[contractField.split('.')[0]!];

/** The api's field errors, by form field; fields the form doesn't have are left out. */
export const fieldErrorsOf = (fields: Record<string, string> = {}) =>
  Object.entries(fields).flatMap(([contractField, reason]) => {
    const field = formFieldOf(contractField);
    return field ? [{ field, reason }] : [];
  });
