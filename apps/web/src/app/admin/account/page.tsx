import type { Metadata } from 'next';

import { AccountDetails } from '#/features/account';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Account · Admin' };

export default async function AdminAccountPage() {
  return <AccountDetails user={await requireAdmin()} />;
}
