import { z } from 'zod';

export const resetPasswordFormSchema = z
  .object({
    // Better Auth's default minPasswordLength
    password: z.string().min(8, 'Use at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
