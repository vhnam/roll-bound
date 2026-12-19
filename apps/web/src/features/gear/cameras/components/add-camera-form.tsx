'use client';

import { useTranslations } from 'next-intl';

import { CameraForm } from '#/features/gear/cameras/components/camera-form';
import { useAddCameraForm } from '#/features/gear/cameras/hooks/use-add-camera-form';

export function AddCameraForm({ returnToRoll }: { returnToRoll?: string }) {
  const translate = useTranslations('cameras.form');
  return (
    <CameraForm
      heading={translate('addTitle')}
      submitLabel={translate('addTitle')}
      controller={useAddCameraForm(returnToRoll)}
      cancelHref={returnToRoll ? `${returnToRoll}?resumeRoll=1` : undefined}
    />
  );
}
