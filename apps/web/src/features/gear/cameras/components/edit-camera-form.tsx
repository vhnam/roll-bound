'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { CameraForm } from '#/features/gear/cameras/components/camera-form';
import {
  CAMERAS_PATH,
  cameraDetailsPath,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useEditCameraForm } from '#/features/gear/cameras/hooks/use-edit-camera-form';
import { type Camera, cameraQuery } from '#/features/gear/cameras/queries';
import { EditScreenState, gearTitle } from '#/features/gear/common';

import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { isNotFound } from '#/shared/lib/api-client';

type EditCameraFormProps = { id: string };

/** The Edit camera screen: loads the camera, then shows the camera form filled in. */
export function EditCameraForm({ id }: EditCameraFormProps) {
  const translate = useTranslations('cameras.details');
  // Read once: a refetch must not replace what the photographer is typing.
  const query = useQuery({
    ...cameraQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Show cached values at once. The edit hook replaces them after the fresh read
  // only while the form is still clean.
  if (query.data && !isNotFound(query.error)) {
    return <EditLoadedCamera camera={query.data} />;
  }

  return (
    <EditScreenState
      noun="camera"
      list={{ path: CAMERAS_PATH, label: translate('back') }}
      isLoading={query.isPending}
      error={query.error}
      isRetrying={query.isRefetching}
      onRetry={() => void query.refetch()}
    />
  );
}

type EditLoadedCameraProps = { camera: Camera };

function EditLoadedCamera({ camera }: EditLoadedCameraProps) {
  const translate = useTranslations('cameras.form');
  const controller = useEditCameraForm(camera);
  const heading = translate('editTitle', {
    title: gearTitle(controller.savedCamera!),
  });
  useDocumentTitle(heading);

  return (
    <CameraForm
      heading={heading}
      subtitle={
        controller.savedCamera!.nickname
          ? `${controller.savedCamera!.brand} ${controller.savedCamera!.model}`
          : null
      }
      submitLabel={translate('save')}
      controller={controller}
      cancelHref={cameraDetailsPath(camera.id)}
    />
  );
}
