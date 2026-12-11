'use client';

import { MountFormScreen } from '#/features/admin-mounts/components/mount-form-screen';
import { useAddMountForm } from '#/features/admin-mounts/hooks/use-mount-form';

export function AddMountForm() {
  return (
    <MountFormScreen
      heading="Add mount"
      submitLabel="Add mount"
      controller={useAddMountForm()}
    />
  );
}
