import { z } from 'zod';

import { MOUNT_FORMATS, MOUNT_STATUSES } from './gear.constants';

// GET /api/mounts: every mount, active and retired, by position, name and ID.
// The picker offers active mounts; Other is added by the form and is not a mount.
export const mountSchema = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  aliases: z.array(z.string()),
  formats: z.array(z.enum(MOUNT_FORMATS)).min(1),
  position: z.int().nonnegative(),
  status: z.enum(MOUNT_STATUSES),
  version: z.int().positive(),
});

export type Mount = z.output<typeof mountSchema>;
