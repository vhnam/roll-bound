import type { Metadata } from 'next';

import { CameraFilmHistory } from '#/features/film-rolls';
import { EditCameraForm } from '#/features/gear/cameras';

export const metadata: Metadata = { title: 'Edit camera' };

export default async function EditCameraPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <EditCameraForm id={id} />
      <CameraFilmHistory cameraId={id} />
    </>
  );
}
