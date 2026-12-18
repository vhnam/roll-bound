import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddLabForm } from '#/features/labs';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addLab') };
}

export default function AddLabPage() {
  return (
    <LabScanners>
      <AddLabForm />
    </LabScanners>
  );
}
