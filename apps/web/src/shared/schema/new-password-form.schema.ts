import { z } from 'zod';

import { passwordFormSchema } from './password.schema';

export const newPasswordFormSchema = z
  .object({
    password: passwordFormSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'validation.passwordsDiffer',
    path: ['confirmPassword'],
  });
