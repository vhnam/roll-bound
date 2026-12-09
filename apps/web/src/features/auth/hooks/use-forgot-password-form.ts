import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { forgotPasswordFormSchema } from '@/features/auth/schema/forgot-password-form.schema';
import { authClient } from '@/shared/lib/auth-client';

export function useForgotPasswordForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    const { error } = await authClient.requestPasswordReset({
      email,
      // Absolute URL: a relative one would resolve against the api origin.
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    if (error) {
      setError('root', {
        message: error.message ?? 'Could not send the reset link.',
      });
    }
  });

  // The api answers the same whether or not the email has an account.
  const sent = isSubmitSuccessful && !errors.root;

  return { register, errors, isSubmitting, onSubmit, sent };
}
