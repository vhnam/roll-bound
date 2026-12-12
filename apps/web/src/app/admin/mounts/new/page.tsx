import type { Metadata } from 'next';

import { AddMountForm } from '#/features/gear/mounts/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Add mount · Admin' };

export default async function AddMountPage() {
  await requireAdmin();
  return <AddMountForm />;
}
