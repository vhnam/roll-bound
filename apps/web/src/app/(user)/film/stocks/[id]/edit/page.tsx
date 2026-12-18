import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditFilmStockForm } from '#/features/film-stocks';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('editFilmStock') };
}

export default async function EditFilmStockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditFilmStockForm id={id} />;
}
