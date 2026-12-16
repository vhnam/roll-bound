import { EditScannerForm } from '#/features/scanners/components/scanner-form';

import { requireAdmin } from '#/server/auth/session';
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditScannerForm id={id} />;
}
