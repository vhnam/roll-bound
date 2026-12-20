import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddCameraForm } from '#/features/gear/cameras';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addCamera') };
}

export default async function AddCameraPage({
  searchParams,
}: {
  searchParams: Promise<{ returnToRoll?: string }>;
}) {
  const { returnToRoll } = await searchParams;
  // Only a roll's own screen: never an address from outside.
  const rollPath =
    returnToRoll &&
    /^\/film\/rolls\/(new|[0-9a-f-]+(\/edit)?)$/i.test(returnToRoll)
      ? returnToRoll
      : undefined;
  return <AddCameraForm returnToRoll={rollPath} />;
}
