import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { RollDetailsWithDevelopment } from './roll-details-with-development';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('filmRoll') };
}

export default async function FilmRollPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RollDetailsWithDevelopment id={id} />;
}
