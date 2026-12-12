import type { Metadata } from 'next';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminHomePage() {
  await requireAdmin();
  return (
    <div className="p-6">
      <h1 className="font-heading text-lg">Admin</h1>
    </div>
  );
}
