import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { REQUEST_PATH_HEADER } from '@/shared/constants/request-headers.constants';
import { env } from '@/shared/lib/env';
import { withNext } from '@/shared/lib/next-path';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

/**
 * The signed-in user, for Server Components. Read-only: they cannot set cookies,
 * so the api is told not to renew the session here. The browser renews it
 * through the auth proxy (useSession in useSessionSync).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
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
}

/** The signed-in user, or a redirect to the sign-in page that comes back here. */
export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const path = (await headers()).get(REQUEST_PATH_HEADER) ?? '/';
    redirect(withNext('/auth/sign-in', path));
  }
  return user;
}

/** For the sign-in and sign-up pages: a signed-in visitor goes to `to` instead. */
export async function redirectSignedIn(to = '/') {
  if (await getSessionUser()) redirect(to);
}
