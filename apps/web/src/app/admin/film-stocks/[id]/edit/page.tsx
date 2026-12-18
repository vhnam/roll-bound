import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditCatalogStockForm } from '#/features/film-stocks/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('editStock') };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditCatalogStockForm id={id} />;
}
