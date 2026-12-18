import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { FilmStockList } from '#/features/film-stocks';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('filmStocks') };
}

export default function FilmStocksPage() {
  return (
    <Suspense>
      <FilmStockList />
    </Suspense>
  );
}
