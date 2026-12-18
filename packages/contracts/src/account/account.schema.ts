import { z } from 'zod';

/** Set by the api on the sign-in that restores an archived account; the web shows it once. */
export const RESTORED_COOKIE = 'roll_bound.restored';

// The limits Better Auth applies at sign-up and password change.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`);

/** PUT /api/account/password: the first password of an account that has none. */
export const createPasswordSchema = z.object({ newPassword: passwordSchema });

export type CreatePassword = z.infer<typeof createPasswordSchema>;
