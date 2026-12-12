import { SignInForm } from '#/features/auth';

import { redirectSignedIn } from '#/server/auth/session';

import { safeNextPath } from '#/shared/lib/auth/next-path';

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  await redirectSignedIn(next);
  return <SignInForm next={next} notice={params.notice} />;
}
