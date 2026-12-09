import { Logger } from '@nestjs/common';
import type { Mailer } from '@nestjs/mail';
import { betterAuth } from 'better-auth';
import type { Pool } from 'pg';

import { env } from '../../core/config/env';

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
        // Not awaited: waiting would make known emails answer slower than unknown ones.
        void mailer
          .send({
            to: user.email,
            subject: 'Reset your Roll Bound password',
            text: `Open this link to choose a new password:\n\n${url}\n\nThe link works for one hour. If you did not ask for this, ignore this email.`,
          })
          .catch((error: Error) =>
            new Logger('Auth').error(
              `Password reset email failed: ${error.message}`
            )
          );
      },
    },
    // POST /api/auth/delete-user; a user with a password must send it.
    user: { deleteUser: { enabled: true } },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
  });
}
