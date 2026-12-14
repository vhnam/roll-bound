import type { Metadata } from 'next';

import { FilmStockDetails } from '#/features/film-stocks';

export const metadata: Metadata = { title: 'Film stock' };

export default async function FilmStockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FilmStockDetails id={id} />;
}
