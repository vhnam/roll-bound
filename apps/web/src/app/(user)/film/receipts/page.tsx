import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { ReceiptList } from '#/features/lab-receipts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('receipts') };
}

export default function ReceiptsPage() {
  return (
    <Suspense>
      <ReceiptList />
    </Suspense>
  );
}
