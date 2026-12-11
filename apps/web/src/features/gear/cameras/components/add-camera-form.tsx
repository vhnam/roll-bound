'use client';

import { CameraFormScreen } from '#/features/gear/cameras/components/camera-form';
import { useAddCameraForm } from '#/features/gear/cameras/hooks/use-add-camera-form';

export function AddCameraForm() {
  return (
    <CameraFormScreen
      heading="Add camera"
      submitLabel="Add camera"
      controller={useAddCameraForm()}
    />
  );
}
