'use client';

import { MountFormScreen } from '#/features/gear/mounts/components/mount-form-screen';
import { useAddMountForm } from '#/features/gear/mounts/hooks/use-mount-form';

export function AddMountForm() {
  return (
    <MountFormScreen
      heading="Add mount"
      submitLabel="Add mount"
      controller={useAddMountForm()}
    />
  );
}
