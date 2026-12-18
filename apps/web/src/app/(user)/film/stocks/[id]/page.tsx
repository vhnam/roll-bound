import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { FilmStockDetails } from '#/features/film-stocks';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('filmStock') };
}

export default async function FilmStockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FilmStockDetails id={id} />;
}
