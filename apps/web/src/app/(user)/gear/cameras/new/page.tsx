import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddCameraForm } from '#/features/gear/cameras';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addCamera') };
}

export default function AddCameraPage() {
  return <AddCameraForm />;
}
