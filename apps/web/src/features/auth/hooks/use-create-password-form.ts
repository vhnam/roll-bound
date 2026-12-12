import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import { resetPasswordFormSchema } from '#/features/auth/schema/reset-password-form.schema';
import { ApiError, apiRequest } from '#/shared/lib/api-client';

export function useCreatePasswordForm(onCreated: () => void) {
  const queryClient = useQueryClient();
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    // A new password and its confirmation, as on the reset screen.
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onChange = () => {
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async ({ password }) => {
    try {
      await apiRequest('/api/account/password', {
        method: 'PUT',
        body: { newPassword: password },
      });
      onCreated();
    } catch (error) {
      setError('root', {
        message:
          error instanceof ApiError
            ? error.message
            : 'Could not create the password. Try again.',
      });
    }
    // Also after a failure: the password may exist by now, and the form must become Change.
    await queryClient.invalidateQueries({ queryKey: ['account'] });
  });

  return { control, errors, isSubmitting, onSubmit, onChange };
}
