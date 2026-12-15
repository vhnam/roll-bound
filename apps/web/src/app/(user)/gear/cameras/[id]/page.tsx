import type { Metadata } from 'next';

import { CameraFilmHistory } from '#/features/film-rolls';
import { CameraDetails } from '#/features/gear/cameras';

export const metadata: Metadata = { title: 'Camera' };

export default async function CameraPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <CameraDetails id={id} />
      <CameraFilmHistory cameraId={id} />
    </>
  );
}
