import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddMountForm } from '#/features/gear/mounts/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('addMount') };
}

export default async function AddMountPage() {
  await requireAdmin();
  return <AddMountForm />;
}
