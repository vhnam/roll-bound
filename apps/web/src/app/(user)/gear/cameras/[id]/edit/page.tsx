import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { CameraFilmHistory } from '#/features/film-rolls';
import { EditCameraForm } from '#/features/gear/cameras';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('editCamera') };
}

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
