import { ForgotPasswordForm } from '@/features/auth';
import { redirectSignedIn } from '@/shared/lib/session';

export default async function ForgotPasswordPage() {
  await redirectSignedIn();
  return <ForgotPasswordForm />;
}
