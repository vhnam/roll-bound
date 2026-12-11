import type { Metadata } from 'next';

import { EditMountForm } from '#/features/admin-mounts';

export const metadata: Metadata = { title: 'Edit mount · Admin' };

export default async function EditMountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditMountForm id={id} />;
}
