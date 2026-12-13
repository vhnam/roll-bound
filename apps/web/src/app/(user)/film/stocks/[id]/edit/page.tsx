import type { Metadata } from 'next';

import { EditFilmStockForm } from '#/features/film-stocks';

export const metadata: Metadata = { title: 'Edit film stock' };

export default async function EditFilmStockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditFilmStockForm id={id} />;
}
