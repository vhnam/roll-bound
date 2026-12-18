import { z } from 'zod';

import { passwordSchema } from '#/features/auth/schema/password.schema';

export const signUpFormSchema = z
  .object({
    name: z.string().trim().min(1, 'auth.validation.nameRequired'),
    email: z.email('auth.validation.emailInvalid'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'validation.passwordsDiffer',
    path: ['confirmPassword'],
  });
