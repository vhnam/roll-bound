import type { Metadata } from 'next';

import { EditMountForm } from '#/features/gear/mounts/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Edit mount · Admin' };

export default async function EditMountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditMountForm id={id} />;
}
