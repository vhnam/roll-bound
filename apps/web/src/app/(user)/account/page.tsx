import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AccountDetails } from '#/features/account';

import { requireSessionUser } from '#/server/auth/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('account') };
}

export default async function AccountPage() {
  return <AccountDetails user={await requireSessionUser()} />;
}
