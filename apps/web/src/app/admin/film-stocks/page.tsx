import type { Metadata } from 'next';

import { FilmStockCatalog } from '#/features/film-stocks/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Film stock catalog · Admin' };

export default async function Page() {
  await requireAdmin();
  return <FilmStockCatalog />;
}
