import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditMountForm } from '#/features/gear/mounts/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('editMount') };
}

export default async function EditMountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <EditMountForm id={id} />;
}
