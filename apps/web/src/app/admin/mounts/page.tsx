import type { Metadata } from 'next';

import { MountList } from '#/features/gear/mounts/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Mounts · Admin' };

export default async function AdminMountsPage() {
  await requireAdmin();
  return <MountList />;
}
