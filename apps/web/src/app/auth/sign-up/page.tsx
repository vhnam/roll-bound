import { SignUpForm } from '#/features/auth';

import { redirectSignedIn } from '#/server/auth/session';

import { safeNextPath } from '#/shared/lib/auth/next-path';

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = safeNextPath((await searchParams).next);
  await redirectSignedIn(next);
  return <SignUpForm next={next} />;
}
