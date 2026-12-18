import { z } from 'zod';

import {
  checkOpticsText,
  checkPurchasePrice,
  detailsFields,
  focalLengthText,
  focalLengthTextOf,
  maxApertureText,
  maxApertureTextOf,
  optionalText,
  parseFocalLength,
  parseMaxAperture,
  presetSettingsOf,
  requiredText,
  STOP_SPACINGS,
  toDetailsBody,
  toDetailsFields,
} from '#/features/gear/common';
import { UNKNOWN_MOUNT } from '#/features/gear/lenses/constants/lenses.constants';
import type { CreateLensBody, Lens } from '#/features/gear/lenses/queries';

// The form holds text as typed; toCreateLensBody turns it into the contract's values.
// The api applies the same rules again (createLensSchema).
export const lensFormSchema = z
  .object({
    brand: requiredText('lenses.validation.brandRequired'),
    model: requiredText('lenses.validation.modelRequired'),
    nickname: optionalText,
    focalLength: focalLengthText,
    maxAperture: maxApertureText,
    // A mount ID or UNKNOWN_MOUNT; empty until one is chosen.
    mountId: z.string().min(1, 'lenses.validation.mountRequired'),
    // The smallest aperture as typed by the select ('' until chosen), the spacing and
    // the recorded markings: the preset plus any the photographer added.
    smallestAperture: z.string(),
    stopSpacing: z.enum([...STOP_SPACINGS, 'custom']),
    apertures: z.array(z.number()),
    ...detailsFields,
    previouslyOwned: z.boolean(),
  })
  .superRefine((values, context) => {
    checkOpticsText(values, context);
    checkPurchasePrice(values, context);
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
    mountId: values.mountId === UNKNOWN_MOUNT ? null : values.mountId,
    ...parseFocalLength(values.focalLength)!,
    ...parseMaxAperture(values.maxAperture)!,
    ownership: values.previouslyOwned ? 'previouslyOwned' : 'owned',
    apertures: values.apertures,
    favorite: false,
    ...toDetailsBody(values),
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
    focalLength: focalLengthTextOf(lens),
    maxAperture: maxApertureTextOf(lens),
    mountId: lens.mountId ?? UNKNOWN_MOUNT,
    ...presetSettingsOf(lens.apertures, widest),
    apertures: lens.apertures,
    ...toDetailsFields(lens),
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
