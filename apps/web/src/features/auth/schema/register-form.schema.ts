import { z } from 'zod';

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name.'),
    email: z.email('Enter a valid email.'),
    // Better Auth's default minPasswordLength
    password: z.string().min(8, 'Use at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
