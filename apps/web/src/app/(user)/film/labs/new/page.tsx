import type { Metadata } from 'next';

import { AddLabForm } from '#/features/labs';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export const metadata: Metadata = { title: 'Add lab' };

export default function AddLabPage() {
  return (
    <LabScanners>
      <AddLabForm />
    </LabScanners>
  );
}
