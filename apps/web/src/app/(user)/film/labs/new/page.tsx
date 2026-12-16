import type { Metadata } from 'next';

import { AddLabForm } from '#/features/labs';

export const metadata: Metadata = { title: 'Add lab' };

export default async function AddLabPage({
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
  return <AddLabForm returnToRoll={rollPath} />;
}
