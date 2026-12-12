import { z } from 'zod';

/** Set by the api on the sign-in that restores an archived account; the web shows it once. */
export const RESTORED_COOKIE = 'roll_bound.restored';

// The limits Better Auth applies at sign-up and password change.
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(128, 'Use at most 128 characters.');

/** PUT /api/account/password: the first password of an account that has none. */
export const createPasswordSchema = z.object({ newPassword: passwordSchema });

export type CreatePassword = z.infer<typeof createPasswordSchema>;
