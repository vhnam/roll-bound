'use client';

import { useQuery } from '@tanstack/react-query';

import { CameraForm } from '#/features/gear/cameras/components/camera-form';
import {
  CAMERAS_PATH,
  cameraDetailsPath,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useEditCameraForm } from '#/features/gear/cameras/hooks/use-edit-camera-form';
import { type Camera, cameraQuery } from '#/features/gear/cameras/queries';
import { EditScreenState, gearTitle } from '#/features/gear/common';

import { useDocumentTitle } from '#/shared/hooks/use-document-title';

type EditCameraFormProps = { id: string };

/** The Edit camera screen: loads the camera, then shows the camera form filled in. */
export function EditCameraForm({ id }: EditCameraFormProps) {
  // Read once: a refetch must not replace what the photographer is typing.
  const query = useQuery({
    ...cameraQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Not before this visit's own read: a cached version would make the next save stale.
  if (query.data && query.isFetchedAfterMount) {
    return <EditLoadedCamera camera={query.data} />;
  }

  return (
    <EditScreenState
      noun="camera"
      list={{ path: CAMERAS_PATH, label: 'Back to cameras' }}
      isLoading={query.isPending || !query.isFetchedAfterMount}
      error={query.error}
      isRetrying={query.isRefetching}
      onRetry={() => void query.refetch()}
    />
  );
}

type EditLoadedCameraProps = { camera: Camera };

function EditLoadedCamera({ camera }: EditLoadedCameraProps) {
  const controller = useEditCameraForm(camera);
  const heading = `Edit ${gearTitle(controller.savedCamera!)}`;
  useDocumentTitle(heading);

  return (
    <CameraForm
      heading={heading}
      subtitle={
        controller.savedCamera!.nickname
          ? `${controller.savedCamera!.brand} ${controller.savedCamera!.model}`
          : null
      }
      submitLabel="Save changes"
      controller={controller}
      cancelHref={cameraDetailsPath(camera.id)}
    />
  );
}
