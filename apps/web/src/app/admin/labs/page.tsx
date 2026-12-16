import type { Metadata } from 'next';

import { LabCatalog } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Lab catalog · Admin' };

export default async function Page() {
  await requireAdmin();
  return <LabCatalog />;
}
