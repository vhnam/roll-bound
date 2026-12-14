import type { Metadata } from 'next';

import { AddCatalogStockForm } from '#/features/film-stocks/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Add catalog stock · Admin' };

export default async function Page() {
  await requireAdmin();
  return <AddCatalogStockForm />;
}
