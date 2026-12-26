import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddReceipt } from '#/app/(user)/film/receipts/receipt-form-fields';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addReceipt') };
}

export default function AddReceiptPage() {
  return <AddReceipt />;
}
