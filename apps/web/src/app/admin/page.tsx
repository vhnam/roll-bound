import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('admin') };
}

export default async function AdminHomePage() {
  await requireAdmin();
  const translate = await getTranslations('adminMeta');
  return (
    <div className="p-6">
      <h1 className="font-heading text-lg">{translate('admin')}</h1>
    </div>
  );
}
