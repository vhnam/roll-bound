import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { CameraList } from '#/features/gear/cameras';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('cameras') };
}

export default function CamerasPage() {
  // The list reads its filters from the query string, which is known only at request time.
  return (
    <Suspense>
      <CameraList />
    </Suspense>
  );
}
