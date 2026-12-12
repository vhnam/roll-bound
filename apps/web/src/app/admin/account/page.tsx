import type { Metadata } from 'next';

import { AccountScreen } from '#/features/auth';
import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Account · Admin' };

export default async function AdminAccountPage() {
  return <AccountScreen user={await requireAdmin()} />;
}
