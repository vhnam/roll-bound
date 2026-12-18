import { z } from 'zod';

import { passwordFormSchema } from '#/shared/schema/password.schema';

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'validation.currentPasswordRequired'),
    password: passwordFormSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'validation.passwordsDiffer',
    path: ['confirmPassword'],
  });
