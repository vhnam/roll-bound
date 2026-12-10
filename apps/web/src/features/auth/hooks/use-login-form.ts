import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { loginFormSchema } from '@/features/auth/schema/login-form.schema';
import { authClient } from '@/shared/lib/auth-client';

/** `next`: a same-origin path to open after logging in. */
export function useLoginForm(next: string) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onError = (message: string) => setError('root', { message });

  // A server error describes the last attempt: drop it once the user edits.
  const onChange = () => {
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async (values) => {
    const { error } = await authClient.signIn.email(values);
    if (error) return onError(error.message ?? 'Could not log in.');
    router.push(next);
  });

  return { register, errors, isSubmitting, onSubmit, onChange, onError };
}
