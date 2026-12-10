import { z } from 'zod';

import {
  apertures,
  checkOptics,
  opticsFields,
} from '@/modules/gear/common/optics.schema';
import {
  createKey,
  omittableOnCreate,
  optionalText,
  ownedGearFields,
  requiredText,
  updateKey,
  WriteMode,
} from '@/modules/gear/common/owned-gear.schema';
import { FILM_FORMATS } from '@/modules/gear/gear.constants';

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
  .regex(SHUTTER_SPEED, 'Enter a fraction of a second, such as 1/125 or 2/1.')
  .refine((speed) => {
    const parsed = parseSpeed(speed);
    // A malformed speed already has the regex error.
    return (
      !parsed ||
      greatestCommonDivisor(parsed.numerator, parsed.denominator) === 1
    );
  }, 'Reduce the fraction, such as 1/2 for 2/4.');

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

function cameraSchema<Key extends z.ZodRawShape>(mode: WriteMode, key: Key) {
  const fields = {
    ...key,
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
export const createCameraSchema = cameraSchema('create', createKey);
// PUT /api/gear/cameras/{id}
export const updateCameraSchema = cameraSchema('update', updateKey);

export type CreateCamera = z.output<typeof createCameraSchema>;
export type UpdateCamera = z.output<typeof updateCameraSchema>;
