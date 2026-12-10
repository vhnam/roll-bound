import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { registerFormSchema } from '@/features/auth/schema/register-form.schema';
import { authClient } from '@/shared/lib/auth-client';

/** `next`: a same-origin path to open after registering. */
export function useRegisterForm(next: string) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onError = (message: string) => setError('root', { message });

  // A server error describes the last attempt: drop it once the user edits.
  const onChange = () => {
    if (errors.root) clearErrors('root');
  };

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) return onError(error.message ?? 'Could not register.');
    router.push(next);
  });

  return { register, errors, isSubmitting, onSubmit, onChange, onError };
}
