import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ScannerCatalog } from '#/features/scanners/admin';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('scanners') };
}

export default async function Page() {
  await requireAdmin();
  return <ScannerCatalog />;
}
