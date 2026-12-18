import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { signUpFormSchema } from '#/features/auth/schema/sign-up-form.schema';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { authClient } from '#/shared/lib/auth/auth-client';

/** `next`: a same-origin path to open after signing up. */
export function useSignUpForm(next: string) {
  const router = useRouter();
  const errorMessage = useErrorMessage();
  // Busy until the next page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onError = (message: string) => setError('root', { message });

  // A server error describes the last attempt: drop it once the user edits.
  const onChange = () => {
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) return onError(errorMessage(error));
    startTransition(() => router.push(next));
  });

  return {
    control,
    errors,
    isSubmitting: isSubmitting || navigating,
    onSubmit,
    onError,
    onChange,
  };
}
