import { z } from 'zod';

import {
  type CreateMountBody,
  MOUNT_DESCRIPTION_MAX_LENGTH,
  MOUNT_NAME_MAX_LENGTH,
} from '@roll-bound/contracts';

import type { AdminMount } from '#/features/gear/mounts/queries';

export const mountFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the mount name.')
    .max(
      MOUNT_NAME_MAX_LENGTH,
      `Use ${MOUNT_NAME_MAX_LENGTH.toLocaleString('en-US')} characters or fewer.`
    ),
  description: z
    .string()
    .max(
      MOUNT_DESCRIPTION_MAX_LENGTH,
      `Use ${MOUNT_DESCRIPTION_MAX_LENGTH.toLocaleString('en-US')} characters or fewer.`
    ),
});

export type MountFormValues = z.infer<typeof mountFormSchema>;

export const EMPTY_MOUNT_FORM: MountFormValues = { name: '', description: '' };

export const toMountFormValues = (mount: AdminMount): MountFormValues => ({
  name: mount.name,
  description: mount.description ?? '',
});

/** The writable fields: a blank description is sent as null. */
export const toMountBody = (
  values: MountFormValues
): Pick<CreateMountBody, 'name' | 'description'> => ({
  name: values.name.trim(),
  description: values.description.trim() || null,
});

/** The form fields that a field error of the api names. */
export function fieldErrorsOf(fields: Record<string, string> | undefined) {
  return Object.entries(fields ?? {}).flatMap(([field, reason]) =>
    field === 'name' || field === 'description'
      ? [{ field: field as keyof MountFormValues, reason }]
      : []
  );
}
