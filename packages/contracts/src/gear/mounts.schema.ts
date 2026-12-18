import { z } from 'zod';

import {
  NOTES_MAX_LENGTH,
  TEXT_MAX_LENGTH,
  optionalText,
  requiredText,
} from '#/common/write.schema';

export const MOUNT_NAME_MAX_LENGTH = TEXT_MAX_LENGTH;
export const MOUNT_DESCRIPTION_MAX_LENGTH = NOTES_MAX_LENGTH;

function mountFields() {
  return {
    name: requiredText,
    // The Markdown text that the description editor writes, as for gear notes.
    description: optionalText(MOUNT_DESCRIPTION_MAX_LENGTH),
  };
}

// POST /api/admin/mounts
export const createMountSchema = z.strictObject({
  id: z.uuid(),
  ...mountFields(),
});
// PUT /api/admin/mounts/{id}
export const updateMountSchema = z.strictObject({
  ...mountFields(),
  expectedVersion: z.int().positive(),
});

export type CreateMount = z.output<typeof createMountSchema>;
export type CreateMountBody = z.input<typeof createMountSchema>;
export type UpdateMount = z.output<typeof updateMountSchema>;
export type UpdateMountBody = z.input<typeof updateMountSchema>;

// GET /api/mounts: every mount that isn't deleted, by name then ID.
export const mountSchema = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
});

export type Mount = z.output<typeof mountSchema>;

// GET /api/admin/mounts and /api/admin/mounts/{id}: a mount plus what only an
// administrator sees. `gearCount` is a number only: the cameras and lenses of every
// account that have the mount.
export const adminMountSchema = mountSchema.extend({
  version: z.int().positive(),
  gearCount: z.int().nonnegative(),
});

export type AdminMount = z.output<typeof adminMountSchema>;
