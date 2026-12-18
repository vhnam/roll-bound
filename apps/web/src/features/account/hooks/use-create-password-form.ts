import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { ApiError, apiRequest } from '#/shared/lib/api-client';
import { newPasswordFormSchema } from '#/shared/schema/new-password-form.schema';

export function useCreatePasswordForm(onCreated: () => void) {
  const queryClient = useQueryClient();
  const translate = useTranslations('account.password');
  const errorMessage = useErrorMessage();
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    // A new password and its confirmation, as on the reset screen.
    resolver: zodResolver(newPasswordFormSchema),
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
            ? errorMessage(error)
            : translate('createFailed'),
      });
    }
    // Also after a failure: the password may exist by now, and the form must become Change.
    await queryClient.invalidateQueries({ queryKey: ['account'] });
  });

  return { control, errors, isSubmitting, onSubmit, onChange };
}
