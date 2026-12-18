import { z } from 'zod';

import { FIELD_REASONS } from '#/common/field-reasons';
import {
  createKey,
  omittableOnCreate,
  optionalText,
  requiredText,
  updateKey,
  type WriteMode,
} from '#/common/write.schema';

import { FILM_FORMATS } from './gear.constants';
import { apertures, checkOptics, opticsFields } from './optics.schema';
import { ownedGearFields } from './owned-gear.schema';

const SHUTTER_SPEED = /^([1-9]\d{0,5})\/([1-9]\d{0,5})$/;

function greatestCommonDivisor(first: number, second: number): number {
  return second === 0 ? first : greatestCommonDivisor(second, first % second);
}

// Null when the text isn't a fraction. Zod runs .refine() even after .regex() fails.
function parseSpeed(speed: string) {
  const match = SHUTTER_SPEED.exec(speed);
  return match
    ? { numerator: Number(match[1]), denominator: Number(match[2]) }
    : null;
}

// A reduced fraction of seconds: "1/125", or "2/1" for two seconds.
const shutterSpeed = z
  .string()
  .regex(SHUTTER_SPEED, FIELD_REASONS.speedFormat)
  .refine((speed) => {
    const parsed = parseSpeed(speed);
    // A malformed speed already has the regex error.
    return (
      !parsed ||
      greatestCommonDivisor(parsed.numerator, parsed.denominator) === 1
    );
  }, FIELD_REASONS.speedReduce);

// Longest first. Reduced fractions make equal durations equal strings, so strictly
// descending also refuses a repeated speed.
const shutterSpeeds = z.array(shutterSpeed).superRefine((speeds, context) => {
  speeds.forEach((speed, index) => {
    if (index === 0) {
      return;
    }
    const previous = parseSpeed(speeds[index - 1]!);
    const current = parseSpeed(speed);
    if (!previous || !current) {
      return;
    }
    // current < previous, compared without division.
    if (
      current.numerator * previous.denominator >=
      previous.numerator * current.denominator
    ) {
      context.addIssue({
        code: 'custom',
        path: [index],
        message: 'List each speed once, from the longest to the shortest.',
      });
    }
  });
});

function builtInLensSchema(mode: WriteMode) {
  return z
    .strictObject({
      name: requiredText,
      ...opticsFields,
      apertures: omittableOnCreate(mode, apertures, []),
      // Separate from the camera's serial number; neither is copied from the other.
      serialNumber: omittableOnCreate(mode, optionalText(), null),
    })
    .superRefine(checkOptics);
}

// `extra` is the create key, the update key, or the read-only fields of a response.
function cameraUnion<Extra extends z.ZodRawShape>(
  mode: WriteMode,
  extra: Extra
) {
  const fields = {
    ...extra,
    ...ownedGearFields(mode),
    format: z.enum(FILM_FORMATS),
    shutterSpeeds: omittableOnCreate(mode, shutterSpeeds, []),
    hasBulb: omittableOnCreate(mode, z.boolean(), false),
    hasTime: omittableOnCreate(mode, z.boolean(), false),
  };

  // The UI calls "fixed" a built-in lens. Each type refuses the other type's fields.
  return z.discriminatedUnion('lensType', [
    z.strictObject({
      ...fields,
      lensType: z.literal('fixed'),
      mountId: z.null(),
      builtInLens: builtInLensSchema(mode),
    }),
    z.strictObject({
      ...fields,
      lensType: z.literal('interchangeable'),
      // A mount ID, or null for Other. The key can't be omitted.
      mountId: z.uuid().nullable(),
      builtInLens: z.null(),
    }),
  ]);
}

// POST /api/gear/cameras
export const createCameraSchema = cameraUnion('create', createKey);
// PUT /api/gear/cameras/{id}
export const updateCameraSchema = cameraUnion('update', updateKey);

export type CreateCamera = z.output<typeof createCameraSchema>;
/** The body a client sends to POST /api/gear/cameras: omitted settings take their defaults. */
export type CreateCameraBody = z.input<typeof createCameraSchema>;
export type UpdateCamera = z.output<typeof updateCameraSchema>;
/** The body a client sends to PUT /api/gear/cameras/{id}. */
export type UpdateCameraBody = z.input<typeof updateCameraSchema>;

// GET /api/gear/cameras and /api/gear/cameras/{id}: the writable fields of either lens
// type plus the read-only ones, so every response carries what a complete update needs.
export const cameraSchema = cameraUnion('update', {
  id: z.uuid(),
  version: z.int().positive(),
  // False once the camera was used on a roll.
  canDelete: z.boolean(),
  loaded: z.boolean(),
  deleteBlockedBy: z.enum(['filmLoaded', 'rollHistory']).nullable(),
  // The mount's current name; null for Other and for a built-in lens.
  mountName: z.string().nullable(),
});

export type Camera = z.output<typeof cameraSchema>;

/** The writable fields of a camera (the same for both lens types), besides expectedVersion. */
export const CAMERA_WRITABLE_FIELDS = Object.keys(
  updateCameraSchema.options[0].shape
).filter((field) => field !== 'expectedVersion') as Exclude<
  keyof UpdateCameraBody,
  'expectedVersion'
>[];
