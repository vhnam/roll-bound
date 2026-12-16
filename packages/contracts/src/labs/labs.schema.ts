import { z } from 'zod';

import { COUNTRY_CODES } from '#/common/countries';
import {
  FILM_PROCESSES,
  STILL_FILM_FORMATS,
} from '#/common/film-stocks.constants';
import {
  httpsUrl,
  NOTES_MAX_LENGTH,
  optionalHttpsUrl,
  optionalText,
  requiredText,
} from '#/common/write.schema';
import { SCANNER_STATUSES } from '#/scanners/scanners.schema';

import {
  LAB_OPERATING_STATUSES,
  LAB_SERVICE_ANSWERS,
  LAB_STATUSES,
} from './labs.constants';

export const LAB_SOCIAL_LINKS_MAX = 5;

// A confirmed list says what is known to be offered; a missing value is "not
// confirmed", so an empty list says nothing and is stored as not recorded (null).
function confirmedList<Values extends readonly [string, ...string[]]>(
  values: Values
) {
  return z
    .array(z.enum(values))
    .nullable()
    .transform((list) => (list?.length ? list : null))
    .default(null);
}

const writableFields = {
  name: requiredText,
  description: optionalText(NOTES_MAX_LENGTH).default(null),
  address: optionalText(500).default(null),
  city: optionalText().default(null),
  country: z.enum(COUNTRY_CODES).nullable().default(null),
  website: optionalHttpsUrl(500).default(null),
  email: optionalText(254)
    .refine(
      (value) => value === null || z.email().safeParse(value).success,
      'Enter an email address.'
    )
    .default(null),
  phone: optionalText(50).default(null),
  socialLinks: z.array(httpsUrl(500)).max(LAB_SOCIAL_LINKS_MAX).default([]),
  operatingStatus: z.enum(LAB_OPERATING_STATUSES).default('unknown'),
  filmFormats: confirmedList(STILL_FILM_FORMATS),
  developmentProcesses: confirmedList(FILM_PROCESSES),
  pushPull: z.enum(LAB_SERVICE_ANSWERS).default('unknown'),
  scanning: z.enum(LAB_SERVICE_ANSWERS).default('unknown'),
  additionalServices: optionalText(500).default(null),
  serviceNotes: optionalText(1000).default(null),
  scannerIds: z.array(z.uuid()).default([]),
  defaultScannerId: z.uuid().nullable().default(null),
};

export const labFieldsSchema = z.strictObject(writableFields);

const validateScanners = (value: {
  scannerIds: string[];
  defaultScannerId: string | null;
}) =>
  (value.defaultScannerId === null ||
    value.scannerIds.includes(value.defaultScannerId)) &&
  new Set(value.scannerIds).size === value.scannerIds.length;

export const createLabSchema = z
  .strictObject({
    id: z.uuid(),
    ...writableFields,
  })
  .refine(validateScanners, {
    path: ['defaultScannerId'],
    message: 'Choose a listed scanner.',
  });

export const updateLabSchema = z
  .strictObject({
    ...writableFields,
    status: z.enum(LAB_STATUSES),
    expectedVersion: z.int().positive(),
  })
  .refine(validateScanners, {
    path: ['defaultScannerId'],
    message: 'Choose a listed scanner.',
  });

export const labSchema = z.strictObject({
  ...writableFields,
  id: z.uuid(),
  scope: z.enum(['public', 'personal']),
  status: z.enum(LAB_STATUSES),
  version: z.int().positive(),
  scanners: z.array(
    z.strictObject({
      id: z.uuid(),
      name: z.string(),
      status: z.enum(SCANNER_STATUSES),
    })
  ),
});

// The caller's own star and notes on a lab. They are never stored on the lab, so
// any account can keep them on any lab it can see. A field left out keeps its
// saved value, so the list's star can save without knowing the notes.
export const saveLabPreferenceSchema = z.strictObject({
  favorite: z.boolean().optional(),
  notes: optionalText(NOTES_MAX_LENGTH).optional(),
  /** Absent for the first save. */
  expectedVersion: z.int().positive().optional(),
});

export const labPreferenceSchema = z.strictObject({
  favorite: z.boolean(),
  notes: z.string().nullable(),
  version: z.int().positive(),
});

/** A lab on the caller's own routes, with the caller's star. */
/** A public lab in the catalog; only administrators get the roll count. */
export const adminLabSchema = labSchema.safeExtend({
  rollCount: z.int().nonnegative(),
});

export const labListItemSchema = labSchema.safeExtend({
  favorite: z.boolean(),
  /** Null until the caller first saves a star or notes. */
  preferenceVersion: z.int().positive().nullable(),
});

/** One lab on the caller's own routes, with the caller's private notes. */
export const labDetailSchema = labListItemSchema.safeExtend({
  notes: z.string().nullable(),
});

export type LabFields = z.output<typeof labFieldsSchema>;
export type CreateLab = z.output<typeof createLabSchema>;
export type CreateLabBody = z.input<typeof createLabSchema>;
export type UpdateLab = z.output<typeof updateLabSchema>;
export type UpdateLabBody = z.input<typeof updateLabSchema>;
export type Lab = z.output<typeof labSchema>;
export type SaveLabPreference = z.output<typeof saveLabPreferenceSchema>;
export type SaveLabPreferenceBody = z.input<typeof saveLabPreferenceSchema>;
export type LabPreference = z.output<typeof labPreferenceSchema>;
export type LabListItem = z.output<typeof labListItemSchema>;
export type LabDetail = z.output<typeof labDetailSchema>;
export type AdminLab = z.output<typeof adminLabSchema>;
