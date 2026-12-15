import type { Metadata } from 'next';

import { AddFilmStockForm } from '#/features/film-stocks';

export const metadata: Metadata = { title: 'Add film stock' };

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
