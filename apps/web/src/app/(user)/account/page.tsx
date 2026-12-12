import type { Metadata } from 'next';

import { AccountDetails } from '#/features/account';

import { requireSessionUser } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Account' };

export default async function AccountPage() {
  return <AccountDetails user={await requireSessionUser()} />;
}
