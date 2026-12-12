'use client';

import { MountForm } from '#/features/gear/mounts/components/mount-form';
import { useAddMountForm } from '#/features/gear/mounts/hooks/use-add-mount-form';

export function AddMountForm() {
  return (
    <MountForm
      heading="Add mount"
      submitLabel="Add mount"
      controller={useAddMountForm()}
    />
  );
}
