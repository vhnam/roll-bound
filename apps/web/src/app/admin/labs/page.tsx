import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { LabCatalog } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('labs') };
}

export default async function Page() {
  await requireAdmin();
  return <LabCatalog />;
}
