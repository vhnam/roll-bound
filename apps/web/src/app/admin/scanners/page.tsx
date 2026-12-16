import type { Metadata } from 'next';

import { ScannerList } from '#/features/scanners/components/scanner-list';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Scanner catalog · Admin' };

export default async function Page() {
  await requireAdmin();
  return <ScannerList admin />;
}
