import { AddScannerForm } from '#/features/scanners/components/scanner-form';

import { requireAdmin } from '#/server/auth/session';
export default async function Page() {
  await requireAdmin();
  return <AddScannerForm />;
}
