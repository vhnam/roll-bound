'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { CameraForm } from '#/features/gear/cameras/components/camera-form';
import {
  CAMERAS_PATH,
  cameraDetailsPath,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useEditCameraForm } from '#/features/gear/cameras/hooks/use-edit-camera-form';
import { type Camera, cameraQuery } from '#/features/gear/cameras/queries';
import { gearTitle } from '#/features/gear/common';

import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { isNotFound } from '#/shared/lib/api-client';

type EditCameraFormProps = { id: string };

/** The Edit camera screen: loads the camera, then shows the camera form filled in. */
export function EditCameraForm({ id }: EditCameraFormProps) {
  // Read once: a refetch must not replace what the photographer is typing.
  const query = useQuery({
    ...cameraQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data) return <EditLoadedCamera camera={query.data} />;

  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the camera"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>
          {isNotFound(query.error)
            ? 'This camera was not found. It may have been deleted.'
            : "Couldn't load this camera."}
        </AlertDescription>
        <AlertAction>
          {isNotFound(query.error) ? (
            <Link
              href={CAMERAS_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Back to cameras
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {query.isRefetching ? 'Retrying…' : 'Retry'}
            </Button>
          )}
        </AlertAction>
      </Alert>
    </div>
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
      submitLabel="Save changes"
      controller={controller}
      cancelHref={cameraDetailsPath(camera.id)}
    />
  );
}
