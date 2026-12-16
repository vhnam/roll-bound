import type { Metadata } from 'next';

import { AddCatalogLabForm } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

export const metadata: Metadata = { title: 'Add catalog lab · Admin' };

export default async function Page() {
  await requireAdmin();
  return <AddCatalogLabForm />;
}
