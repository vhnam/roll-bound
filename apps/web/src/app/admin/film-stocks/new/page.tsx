import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddCatalogStockForm } from '#/features/film-stocks/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('addStock') };
}

export default async function Page() {
  await requireAdmin();
  return <AddCatalogStockForm />;
}
