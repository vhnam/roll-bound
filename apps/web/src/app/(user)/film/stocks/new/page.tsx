import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddFilmStockForm } from '#/features/film-stocks';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addFilmStock') };
}

export default async function AddFilmStockPage({
  searchParams,
}: {
  searchParams: Promise<{ returnToRoll?: string }>;
}) {
  const { returnToRoll } = await searchParams;
  const rollPath =
    returnToRoll &&
    /^\/film\/rolls\/(new|[0-9a-f-]+\/edit)$/i.test(returnToRoll)
      ? returnToRoll
      : undefined;
  return <AddFilmStockForm returnToRoll={rollPath} />;
}
