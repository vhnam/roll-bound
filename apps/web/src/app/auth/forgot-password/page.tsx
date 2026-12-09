import { ForgotPasswordForm } from '@/features/auth';
import { redirectSignedIn } from '@/shared/lib/session';

export default async function ForgotPasswordPage() {
  await redirectSignedIn();
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <ForgotPasswordForm />
    </main>
  );
}
