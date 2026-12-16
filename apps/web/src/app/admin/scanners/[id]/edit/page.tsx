import { EditCatalogScannerForm } from '#/features/scanners/admin';

import { requireAdmin } from '#/server/auth/session';
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditCatalogScannerForm id={id} />;
}
