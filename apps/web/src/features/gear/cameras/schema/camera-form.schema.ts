import { z } from 'zod';

import { FILM_FORMATS, LENS_TYPES } from '@roll-bound/contracts';

import { UNKNOWN_MOUNT } from '#/features/gear/cameras/constants/cameras.constants';
import {
  isRangeInOrder,
  SPEED_STEPS,
  speedSettingsOf,
} from '#/features/gear/cameras/lib/shutter-speeds';
import type { Camera, CreateCameraBody } from '#/features/gear/cameras/queries';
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

// The form holds text as typed, and both lens types' fields: switching back restores
// the other type's values (AC4). Only the selected type is checked and sent.
// The api applies the same rules again (createCameraSchema).
export const cameraFormSchema = z
  .object({
    brand: requiredText('cameras.validation.brandRequired'),
    model: requiredText('cameras.validation.modelRequired'),
    nickname: optionalText,
    format: z.enum(FILM_FORMATS).or(z.literal('')),
    lensType: z.enum(LENS_TYPES).or(z.literal('')),
    // A mount ID or UNKNOWN_MOUNT; empty until one is chosen.
    mountId: z.string(),
    builtInLensName: z.string(),
    focalLength: z.string(),
    maxAperture: z.string(),
    smallestAperture: z.string(),
    stopSpacing: z.enum([...STOP_SPACINGS, 'custom']),
    apertures: z.array(z.number()),
    lensSerialNumber: optionalText,
    // The range and steps are editor controls; the list is what is saved.
    slowestSpeed: z.string(),
    fastestSpeed: z.string(),
    speedSteps: z.enum([...SPEED_STEPS, 'custom']),
    shutterSpeeds: z.array(z.string()),
    hasBulb: z.boolean(),
    hasTime: z.boolean(),
    ...detailsFields,
    previouslyOwned: z.boolean(),
  })
  .superRefine((values, context) => {
    const requireField = (
      path: string,
      isMissing: boolean,
      message: string
    ) => {
      if (isMissing)
        context.addIssue({ code: 'custom', path: [path], message });
    };
    requireField(
      'format',
      values.format === '',
      'cameras.validation.formatRequired'
    );
    requireField(
      'lensType',
      values.lensType === '',
      'cameras.validation.lensTypeRequired'
    );

    if (values.lensType === 'interchangeable') {
      requireField(
        'mountId',
        values.mountId === '',
        'cameras.validation.mountRequired'
      );
    }
    if (values.lensType === 'fixed') {
      const name = requiredText(
        'cameras.validation.lensNameRequired'
      ).safeParse(values.builtInLensName);
      requireField(
        'builtInLensName',
        !name.success,
        name.error?.issues[0]?.message ?? ''
      );
      for (const [path, schema] of [
        ['focalLength', focalLengthText],
        ['maxAperture', maxApertureText],
      ] as const) {
        const result = schema.safeParse(values[path]);
        requireField(
          path,
          !result.success,
          result.error?.issues[0]?.message ?? ''
        );
      }
      checkOpticsText(values, context);
    }

    if (
      values.slowestSpeed &&
      values.fastestSpeed &&
      !isRangeInOrder(values.slowestSpeed, values.fastestSpeed)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['fastestSpeed'],
        message: 'cameras.validation.speedOrder',
      });
    }
    checkPurchasePrice(values, context);
  });

export type CameraFormValues = z.input<typeof cameraFormSchema>;
export type CameraFormField = keyof CameraFormValues;

export const EMPTY_CAMERA_FORM: CameraFormValues = {
  brand: '',
  model: '',
  nickname: '',
  // Most cameras photographers log are 35mm (Nam, 2026-12-11). The lens type has no default.
  format: '35mm',
  lensType: '',
  mountId: '',
  builtInLensName: '',
  focalLength: '',
  maxAperture: '',
  smallestAperture: '',
  stopSpacing: 'full',
  apertures: [],
  lensSerialNumber: '',
  slowestSpeed: '',
  fastestSpeed: '',
  speedSteps: 'full',
  shutterSpeeds: [],
  hasBulb: false,
  hasTime: false,
  serialNumber: '',
  condition: '',
  purchaseDate: '',
  purchaseAmount: '',
  purchaseCurrency: '',
  notes: '',
  previouslyOwned: false,
};

/** The create body for valid form values; `id` is the draft's client-generated ID. */
export function toCreateCameraBody(id: string, values: CameraFormValues) {
  const common = {
    id,
    brand: values.brand.trim(),
    model: values.model.trim(),
    nickname: values.nickname.trim() || null,
    // Valid values have a format.
    format: values.format as Exclude<CameraFormValues['format'], ''>,
    shutterSpeeds: values.shutterSpeeds,
    hasBulb: values.hasBulb,
    hasTime: values.hasTime,
    ownership: values.previouslyOwned
      ? ('previouslyOwned' as const)
      : ('owned' as const),
    favorite: false,
    ...toDetailsBody(values),
  };
  return (
    values.lensType === 'fixed'
      ? {
          ...common,
          lensType: 'fixed',
          mountId: null,
          builtInLens: {
            name: values.builtInLensName.trim(),
            ...parseFocalLength(values.focalLength)!,
            ...parseMaxAperture(values.maxAperture)!,
            apertures: values.apertures,
            serialNumber: values.lensSerialNumber.trim() || null,
          },
        }
      : {
          ...common,
          lensType: 'interchangeable',
          mountId: values.mountId === UNKNOWN_MOUNT ? null : values.mountId,
          builtInLens: null,
        }
  ) satisfies CreateCameraBody;
}

/** The form values of a saved camera, as the photographer would type them. */
export function toCameraFormValues(camera: Camera): CameraFormValues {
  const lens = camera.builtInLens;
  const widest = lens
    ? Math.min(
        lens.maxApertureWide,
        lens.maxApertureTele ?? lens.maxApertureWide
      )
    : null;
  return {
    ...EMPTY_CAMERA_FORM,
    brand: camera.brand,
    model: camera.model,
    nickname: camera.nickname ?? '',
    format: camera.format,
    lensType: camera.lensType,
    mountId:
      camera.lensType === 'interchangeable'
        ? (camera.mountId ?? UNKNOWN_MOUNT)
        : '',
    ...(lens && {
      builtInLensName: lens.name,
      focalLength: focalLengthTextOf(lens),
      maxAperture: maxApertureTextOf(lens),
      ...presetSettingsOf(lens.apertures, widest!),
      apertures: lens.apertures,
      lensSerialNumber: lens.serialNumber ?? '',
    }),
    ...speedSettingsOf(camera.shutterSpeeds),
    shutterSpeeds: camera.shutterSpeeds,
    hasBulb: camera.hasBulb,
    hasTime: camera.hasTime,
    ...toDetailsFields(camera),
    previouslyOwned: camera.ownership === 'previouslyOwned',
  };
}

// The api reports errors by contract field; each belongs to one form field.
const FORM_FIELD_OF: Record<string, CameraFormField> = {
  brand: 'brand',
  model: 'model',
  nickname: 'nickname',
  format: 'format',
  lensType: 'lensType',
  mountId: 'mountId',
  'builtInLens.name': 'builtInLensName',
  'builtInLens.focalMinMm': 'focalLength',
  'builtInLens.focalMaxMm': 'focalLength',
  'builtInLens.maxApertureWide': 'maxAperture',
  'builtInLens.maxApertureTele': 'maxAperture',
  'builtInLens.apertures': 'apertures',
  'builtInLens.serialNumber': 'lensSerialNumber',
  builtInLens: 'builtInLensName',
  shutterSpeeds: 'shutterSpeeds',
  serialNumber: 'serialNumber',
  condition: 'condition',
  purchaseDate: 'purchaseDate',
  purchasePrice: 'purchaseAmount',
  'purchasePrice.currency': 'purchaseCurrency',
  notes: 'notes',
};

// "builtInLens.apertures.3" belongs to the field of "builtInLens.apertures".
function formFieldOf(contractField: string) {
  const parts = contractField.split('.');
  for (let length = parts.length; length > 0; length -= 1) {
    const field = FORM_FIELD_OF[parts.slice(0, length).join('.')];
    if (field) return field;
  }
  return undefined;
}

/** The api's field errors, by form field; fields the form doesn't have are left out. */
export const fieldErrorsOf = (fields: Record<string, string> = {}) =>
  Object.entries(fields).flatMap(([contractField, reason]) => {
    const field = formFieldOf(contractField);
    return field ? [{ field, reason }] : [];
  });
