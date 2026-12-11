import type { Mailer } from '@nestjs/mail';
import { betterAuth } from 'better-auth';
import type { Pool } from 'pg';

import type { Role } from '@roll-bound/contracts';

import { env } from '#/core/config/env';

import { ResetPasswordMail } from './mails/reset-password.mail';

export function createAuth(pool: Pool, mailer: Pick<Mailer, 'send'>) {
  return betterAuth({
    database: pool,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.BETTER_AUTH_TRUSTED_ORIGINS,
    emailAndPassword: {
      enabled: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await mailer.send(ResetPasswordMail, {
          to: user.email,
          data: { url },
        });
      },
    },
    // POST /api/auth/delete-user; a user with a password must send it.
    user: {
      deleteUser: { enabled: true },
      additionalFields: {
        // input: false makes sign-up and account updates ignore a sent role. Only
        // `pnpm user:set-role` changes it. Do not enable the session cookie cache:
        // a removed role would keep working until the cache expires.
        role: {
          type: 'string',
          defaultValue: 'user' satisfies Role,
          input: false,
        },
      },
    },
    advanced: {
      // Better Auth hands slow work such as the reset email here instead of awaiting it,
      // so known and unknown emails answer equally fast. It logs a failed task itself.
      backgroundTasks: { handler: (task) => void task },
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
  });
}
