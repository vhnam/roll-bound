import { z } from 'zod';

import {
  createKey,
  omittableOnCreate,
  updateKey,
  type WriteMode,
} from '#/common/write.schema';

import { apertures, checkOptics, opticsFields } from './optics.schema';
import { ownedGearFields } from './owned-gear.schema';

function lensFields(mode: WriteMode) {
  return {
    ...ownedGearFields(mode),
    // A mount ID, or null for Other. The key can't be omitted.
    mountId: z.uuid().nullable(),
    ...opticsFields,
    apertures: omittableOnCreate(mode, apertures, []),
  };
}

// POST /api/gear/lenses
export const createLensSchema = z
  .strictObject({ ...createKey, ...lensFields('create') })
  .superRefine(checkOptics);
// PUT /api/gear/lenses/{id}
export const updateLensSchema = z
  .strictObject({ ...updateKey, ...lensFields('update') })
  .superRefine(checkOptics);

export type CreateLens = z.output<typeof createLensSchema>;
/** The body a client sends to POST /api/gear/lenses: omitted inventory fields take their defaults. */
export type CreateLensBody = z.input<typeof createLensSchema>;
export type UpdateLens = z.output<typeof updateLensSchema>;
/** The body a client sends to PUT /api/gear/lenses/{id}. */
export type UpdateLensBody = z.input<typeof updateLensSchema>;

// GET /api/gear/lenses and /api/gear/lenses/{id}: the writable fields plus the
// read-only ones, so every response carries what a complete update needs.
export const lensSchema = z.strictObject({
  id: z.uuid(),
  ...lensFields('update'),
  version: z.int().positive(),
  // False once the lens was used on a roll.
  canDelete: z.boolean(),
  // The mount's current name; null for Other.
  mountName: z.string().nullable(),
});

export type Lens = z.output<typeof lensSchema>;

/** The writable fields of a lens, the keys a complete update sends besides expectedVersion. */
export const LENS_WRITABLE_FIELDS = Object.keys(
  lensFields('update')
) as (keyof ReturnType<typeof lensFields>)[];
