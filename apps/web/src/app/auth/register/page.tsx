import { RegisterForm } from '@/features/auth';
import { safeNextPath } from '@/shared/lib/next-path';
import { redirectSignedIn } from '@/shared/lib/session';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = safeNextPath((await searchParams).next);
  await redirectSignedIn(next);
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <RegisterForm next={next} />
    </main>
  );
}
