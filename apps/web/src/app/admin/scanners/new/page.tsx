import { AddScannerForm } from '#/features/scanners/components/scanner-form';

import { requireAdmin } from '#/server/auth/session';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnToRoll?: string }>;
}) {
  await requireAdmin();
  const { returnToRoll } = await searchParams;
  const returnPath =
    returnToRoll &&
    /^\/admin\/labs\/(new|[0-9a-f-]+\/edit)$/i.test(returnToRoll)
      ? returnToRoll
      : undefined;
  return <AddScannerForm returnToRoll={returnPath} />;
}
