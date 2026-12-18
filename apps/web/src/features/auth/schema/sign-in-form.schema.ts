import { z } from 'zod';

export const signInFormSchema = z.object({
  email: z.email('auth.validation.emailInvalid'),
  password: z.string().min(1, 'auth.validation.passwordRequired'),
});
