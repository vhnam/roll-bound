import { z } from 'zod';

import {
  apertures,
  checkOptics,
  opticsFields,
} from '@/modules/gear/common/optics.schema';
import {
  createKey,
  omittableOnCreate,
  ownedGearFields,
  updateKey,
  WriteMode,
} from '@/modules/gear/common/owned-gear.schema';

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
export type UpdateLens = z.output<typeof updateLensSchema>;
