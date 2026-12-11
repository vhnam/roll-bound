import { ResetPasswordForm } from '#/features/auth';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;
  return (
    <ResetPasswordForm token={typeof token === 'string' ? token : undefined} />
  );
}
