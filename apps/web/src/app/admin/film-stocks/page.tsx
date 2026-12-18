import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { FilmStockCatalog } from '#/features/film-stocks/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('filmStocks') };
}

export default async function Page() {
  await requireAdmin();
  return <FilmStockCatalog />;
}
