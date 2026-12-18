import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { forgotPasswordFormSchema } from '#/features/auth/schema/forgot-password-form.schema';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { authClient } from '#/shared/lib/auth/auth-client';

export function useForgotPasswordForm() {
  const errorMessage = useErrorMessage();
  const {
    control,
    handleSubmit,
    getValues,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: '' },
  });

  // A server error describes the last attempt: drop it once the user edits.
  const onChange = () => {
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async ({ email }) => {
    const { error } = await authClient.requestPasswordReset({
      email,
      // Absolute URL: the api puts it in links and redirects as given.
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    if (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  // The api answers the same whether or not the email has an account.
  const sent = isSubmitSuccessful && !errors.root;

  return {
    control,
    errors,
    isSubmitting,
    onSubmit,
    onChange,
    sent,
    email: getValues('email'),
  };
}
