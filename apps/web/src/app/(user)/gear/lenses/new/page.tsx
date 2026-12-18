import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddLensForm } from '#/features/gear/lenses';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('lenses.meta'))('add') };
}

export default function AddLensPage() {
  return <AddLensForm />;
}
