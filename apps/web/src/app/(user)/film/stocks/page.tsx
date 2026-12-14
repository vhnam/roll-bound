import type { Metadata } from 'next';
import { Suspense } from 'react';

import { FilmStockList } from '#/features/film-stocks';

export const metadata: Metadata = { title: 'Film stocks' };

export default function FilmStocksPage() {
  return (
    <Suspense>
      <FilmStockList />
    </Suspense>
  );
}
