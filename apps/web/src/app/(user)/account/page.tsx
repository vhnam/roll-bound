import type { Metadata } from 'next';

import { AccountScreen } from '#/features/auth';
import { requireSessionUser } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Account' };

export default async function AccountPage() {
  return <AccountScreen user={await requireSessionUser()} />;
}
