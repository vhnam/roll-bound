import { SignInForm } from '@/features/auth';
import { safeNextPath } from '@/shared/lib/next-path';
import { redirectSignedIn } from '@/shared/lib/session';

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = safeNextPath((await searchParams).next);
  await redirectSignedIn(next);
  return <SignInForm next={next} />;
}
