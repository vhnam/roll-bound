import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditLensForm } from '#/features/gear/lenses';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('lenses.meta'))('edit') };
}

export default async function EditLensPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditLensForm id={id} />;
}
