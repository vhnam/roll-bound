import type { Metadata } from 'next';

import { AddFilmStockForm } from '#/features/film-stocks';

export const metadata: Metadata = { title: 'Add film stock' };

export default function AddFilmStockPage() {
  return <AddFilmStockForm />;
}
