import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { changePasswordFormSchema } from '#/features/account/schema/change-password-form.schema';

import { authClient } from '#/shared/lib/auth/auth-client';

export function useChangePasswordForm() {
  const [done, setDone] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });

  // A message describes the last attempt: drop it once the user edits.
  const onChange = () => {
    setDone(false);
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async ({ currentPassword, password }) => {
    setDone(false);
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword: password,
      revokeOtherSessions: true,
    });
    if (error?.code === 'INVALID_PASSWORD') {
      setError(
        'currentPassword',
        { message: 'Your current password is wrong.' },
        { shouldFocus: true }
      );
    } else if (error) {
      setError('root', {
        message: error.message ?? 'Could not change the password.',
      });
    } else {
      reset();
      setDone(true);
    }
  });

  return { control, errors, isSubmitting, onSubmit, onChange, done };
}
