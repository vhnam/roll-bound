import { z } from 'zod';

import {
  type CreateMountBody,
  MOUNT_DESCRIPTION_MAX_LENGTH,
  MOUNT_NAME_MAX_LENGTH,
} from '@roll-bound/contracts';

import type { AdminMount } from '#/features/gear/mounts/queries';

// The messages are keys of the `mounts` messages: a field shows them translated (useFieldMessage).
export const mountFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'mounts.nameRequired')
    .max(MOUNT_NAME_MAX_LENGTH, 'mounts.nameMax'),
  description: z
    .string()
    .max(MOUNT_DESCRIPTION_MAX_LENGTH, 'mounts.descriptionMax'),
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

/** The form fields that a field error of the api names. The api's reason is English: the screen words it. */
export function fieldErrorsOf(fields: Record<string, string> | undefined) {
  return Object.keys(fields ?? {}).filter(
    (field): field is keyof MountFormValues =>
      field === 'name' || field === 'description'
  );
}
