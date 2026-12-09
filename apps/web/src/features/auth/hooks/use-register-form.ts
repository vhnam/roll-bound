import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { registerFormSchema } from '@/features/auth/schema/register-form.schema';
import { authClient } from '@/shared/lib/auth-client';

export function useRegisterForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onError = (message: string) => setError('root', { message });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) return onError(error.message ?? 'Could not register.');
    router.push('/');
  });

  return { register, errors, isSubmitting, onSubmit, onError };
}
