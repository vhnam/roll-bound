import type { Mailer } from '@nestjs/mail';
import { betterAuth } from 'better-auth';
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from 'better-auth/api';
import { parseCookies } from 'better-auth/cookies';
import type { Pool } from 'pg';

import {
  ERROR_CODES,
  LANGUAGE_COOKIE,
  type Language,
  resolveLanguage,
  RESTORED_COOKIE,
  type Role,
  type SessionUser,
} from '@roll-bound/contracts';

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
      sendResetPassword: async ({ user, url }, request) => {
        // No chosen language: the cookie, then Accept-Language, of the reset request.
        const cookie = parseCookies(request?.headers.get('cookie') ?? '').get(
          LANGUAGE_COOKIE
        );
        const language = resolveLanguage({
          // The callback's user type lacks additional fields, and Better Auth offers no typed way to add them.
          account: (user as { language?: string | null }).language,
          cookie,
          acceptLanguage: request?.headers.get('accept-language'),
        });
        await mailer.send(ResetPasswordMail, {
          to: user.email,
          data: { url, language },
        });
      },
    },
    // POST /api/auth/delete-user; the hook below refuses an admin, and
    // makes a user with a password send it.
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
        // Set by PUT /api/account/language. No default: until chosen, the web app
        // follows the browser's language.
        language: {
          type: 'string',
          required: false,
          input: false,
        },
        // Set by POST /api/account/archive, cleared by the next sign-in.
        archivedAt: {
          type: 'date',
          required: false,
          input: false,
          returned: false,
        },
      },
    },
    databaseHooks: {
      session: {
        create: {
          after: async ({ userId }, context) => {
            const { rowCount } = await pool.query(
              'UPDATE "user" SET "archivedAt" = NULL WHERE id = $1 AND "archivedAt" IS NOT NULL',
              [userId]
            );
            // Readable by the web app, which says so once and deletes it.
            if (rowCount) {
              context?.setCookie(RESTORED_COOKIE, '1', {
                path: '/',
                maxAge: 300,
                sameSite: 'lax',
                secure: env.BETTER_AUTH_URL.startsWith('https://'),
              });
            }
          },
        },
      },
    },
    // Better Auth deletes on a recent session alone. Refused for an admin, whose role only the
    // operator removes; an account with a password must send it.
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== '/delete-user') return;
        const session = await getSessionFromCtx(ctx);
        if (!session) return;
        if (session.user.role === ('admin' satisfies Role)) {
          throw new APIError('FORBIDDEN', {
            code: ERROR_CODES.ADMIN_DELETE_BLOCKED,
            message: 'An administrator account cannot be deleted.',
          });
        }
        if (ctx.body?.password) return;
        const account = await ctx.context.internalAdapter.findCredentialAccount(
          session.user.id
        );
        if (account?.password) {
          throw new APIError('BAD_REQUEST', {
            code: ERROR_CODES.PASSWORD_REQUIRED,
            message: 'Enter your password to delete the account.',
          });
        }
      }),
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

type AuthUser = ReturnType<typeof createAuth>['$Infer']['Session']['user'];
type Assert<Shape extends SessionUser> = Shape;

// type-check fails here when the auth config stops returning the user the web app expects.
// Better Auth types `role` and `language` as plain strings; only `user:set-role` and
// PUT /api/account/language write them, from ROLES and LANGUAGES.
export type SessionUserCheck = Assert<
  Omit<AuthUser, 'role' | 'language'> & {
    role: NonNullable<AuthUser['role']> extends string ? Role : never;
    language?: Language | null;
  }
>;
