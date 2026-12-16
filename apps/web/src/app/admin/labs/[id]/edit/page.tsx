import type { Metadata } from 'next';

import { EditCatalogLabForm } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Edit catalog lab · Admin' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditCatalogLabForm id={id} />;
}
