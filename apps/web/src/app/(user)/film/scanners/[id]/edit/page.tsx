import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditScannerForm } from '#/features/scanners/components/scanner-form';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('editScanner') };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditScannerForm id={id} />;
}
