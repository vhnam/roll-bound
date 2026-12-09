import { ResetPasswordForm } from '@/features/auth';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <ResetPasswordForm
        token={typeof token === 'string' ? token : undefined}
      />
    </main>
  );
}
