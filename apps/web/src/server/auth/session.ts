import { cookies, headers } from 'next/headers';
import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';

import type { SessionUser } from '@roll-bound/contracts';

import { env } from '#/server/env';

import { REQUEST_PATH_HEADER } from '#/shared/constants/request-headers.constants';
import { withNext } from '#/shared/lib/auth/next-path';

/**
 * The signed-in user, for Server Components. Read-only: they cannot set cookies,
 * so the api is told not to renew the session here. The browser renews it
 * through the auth proxy (useSession in useSessionSync).
 */
// Cached per request: the layout, the page and the language lookup share one api call.
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const cookie = (await cookies()).toString();
  if (!cookie) return null;

  const res = await fetch(
    `${env.API_URL}/api/auth/get-session?disableRefresh=true`,
    { headers: { cookie }, cache: 'no-store' }
  );
  // Thrown, not null: an unreachable api shows the error page instead of signing the user out.
  if (!res.ok) throw new Error(`Session lookup failed with ${res.status}.`);
  const body = (await res.json()) as { user: SessionUser } | null;
  return body?.user ?? null;
});

/** The signed-in user, or a redirect to the sign-in page that comes back here. */
export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const path = (await headers()).get(REQUEST_PATH_HEADER) ?? '/';
    redirect(withNext('/auth/sign-in', path));
  }
  return user;
}

/** The signed-in administrator. Anyone else gets "not found", so admin addresses are not confirmed to exist. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireSessionUser();
  if (user.role !== 'admin') notFound();
  return user;
}

/** For the sign-in and sign-up pages: a signed-in visitor goes to `to` instead. */
export async function redirectSignedIn(to = '/') {
  if (await getSessionUser()) redirect(to);
}
