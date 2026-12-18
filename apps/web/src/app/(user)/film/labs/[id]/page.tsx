import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { LabDetails } from '#/features/labs';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('lab') };
}

export default async function LabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LabDetails id={id} />;
}
