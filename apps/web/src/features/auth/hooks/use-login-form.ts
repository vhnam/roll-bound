import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { loginFormSchema } from '@/features/auth/schema/login-form.schema';
import { authClient } from '@/shared/lib/auth-client';

export function useLoginForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onError = (message: string) => setError('root', { message });

  const onSubmit = handleSubmit(async (values) => {
    const { error } = await authClient.signIn.email(values);
    if (error) return onError(error.message ?? 'Could not log in.');
    router.push('/');
  });

  return { register, errors, isSubmitting, onSubmit, onError };
}
