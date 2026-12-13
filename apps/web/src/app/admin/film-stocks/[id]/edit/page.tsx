import type { Metadata } from 'next';

import { EditCatalogStockForm } from '#/features/film-stocks/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Edit catalog stock · Admin' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditCatalogStockForm id={id} />;
}
