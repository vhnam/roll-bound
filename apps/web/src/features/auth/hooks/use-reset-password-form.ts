import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { resetPasswordFormSchema } from '@/features/auth/schema/reset-password-form.schema';
import { authClient } from '@/shared/lib/auth-client';

export function useResetPasswordForm(token: string | undefined) {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    resolver: zodResolver(resetPasswordFormSchema),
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
      setError('root', {
        message: error.message ?? 'Could not reset the password.',
      });
    }
  });

  const done = isSubmitSuccessful && !errors.root;

  return { register, errors, isSubmitting, onSubmit, onChange, done };
}
