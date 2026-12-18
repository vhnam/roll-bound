import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AccountDetails } from '#/features/account';

import { requireAdmin } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('adminAccount') };
}

export default async function AdminAccountPage() {
  return <AccountDetails user={await requireAdmin()} />;
}
