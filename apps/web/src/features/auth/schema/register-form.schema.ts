import { z } from 'zod';

import { passwordSchema } from '@/features/auth/schema/password.schema';

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name.'),
    email: z.email('Enter a valid email.'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
