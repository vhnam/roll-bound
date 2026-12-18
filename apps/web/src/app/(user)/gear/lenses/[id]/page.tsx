import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { LensDetails } from '#/features/gear/lenses';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('lenses.meta'))('lens') };
}

export default async function LensPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LensDetails id={id} />;
}
