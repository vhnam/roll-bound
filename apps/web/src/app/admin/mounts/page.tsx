import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { MountList } from '#/features/gear/mounts/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('mounts') };
}

export default async function AdminMountsPage() {
  await requireAdmin();
  return <MountList />;
}
