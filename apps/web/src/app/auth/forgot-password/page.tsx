import { ForgotPasswordForm } from '#/features/auth';

import { redirectSignedIn } from '#/server/auth/session';

export default async function ForgotPasswordPage() {
  await redirectSignedIn();
  return <ForgotPasswordForm />;
}
