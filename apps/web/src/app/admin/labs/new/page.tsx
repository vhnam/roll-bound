import type { Metadata } from 'next';

import { AddCatalogLabForm } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export const metadata: Metadata = { title: 'Add catalog lab · Admin' };

export default async function Page() {
  await requireAdmin();
  return (
    <LabScanners>
      <AddCatalogLabForm />
    </LabScanners>
  );
}
