import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { authClient } from '#/shared/lib/auth/auth-client';
import { newPasswordFormSchema } from '#/shared/schema/new-password-form.schema';

export function useResetPasswordForm(token: string | undefined) {
  const errorMessage = useErrorMessage();
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    resolver: zodResolver(newPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  // A server error describes the last attempt: drop it once the user edits.
  const onChange = () => {
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async ({ password }) => {
    const { error } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    if (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  const done = isSubmitSuccessful && !errors.root;

  return { control, errors, isSubmitting, onSubmit, onChange, done };
}
