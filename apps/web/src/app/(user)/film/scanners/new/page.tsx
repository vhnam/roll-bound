import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddScannerForm } from '#/features/scanners/components/scanner-form';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addScanner') };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnToRoll?: string }>;
}) {
  const { returnToRoll } = await searchParams;
  const rollPath =
    returnToRoll &&
    /^\/film\/(rolls|labs)\/(new|[0-9a-f-]+(?:\/edit)?)$/i.test(returnToRoll)
      ? returnToRoll
      : undefined;
  return <AddScannerForm returnToRoll={rollPath} />;
}
