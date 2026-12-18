import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { CameraFilmHistory } from '#/features/film-rolls';
import { CameraDetails } from '#/features/gear/cameras';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('camera') };
}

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
