import type { Metadata } from 'next';

import { ScannerCatalog } from '#/features/scanners/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Scanner catalog · Admin' };

export default async function Page() {
  await requireAdmin();
  return <ScannerCatalog />;
}
