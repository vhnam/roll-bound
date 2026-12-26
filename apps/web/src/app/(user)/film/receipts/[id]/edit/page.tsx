import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditReceipt } from '#/app/(user)/film/receipts/receipt-form-fields';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('editReceipt') };
}

export default async function EditReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditReceipt id={id} />;
}
