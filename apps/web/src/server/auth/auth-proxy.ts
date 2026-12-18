import 'server-only';
import type { NextRequest } from 'next/server';

import { env } from '#/server/env';

import { HTTP_STATUS } from '#/shared/constants/http-status.constants';

// The Better Auth routes the web app uses; anything else answers 404 without reaching the api.
const ALLOWED_ROUTES = new Set([
  'GET /get-session',
  'GET /callback/google',
  'GET /error',
  'POST /sign-in/email',
  'POST /sign-up/email',
  'POST /sign-in/social',
  'POST /sign-out',
  'POST /request-password-reset',
  'POST /reset-password',
  'GET /list-accounts',
  'POST /change-password',
  'POST /delete-user',
]);
// The link in the reset email: GET /reset-password/<token>.
const RESET_LINK = /^\/reset-password\/[\w-]+$/;

const FORWARDED_REQUEST_HEADERS = [
  'cookie',
  'content-type',
  'origin',
  'user-agent',
  // The reset email follows it when the account has no language.
  'accept-language',
  // shortcut: trusts the header the hosting proxy sets; revisit when the deploy target is known.
  'x-forwarded-for',
];
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'location'];

const webOrigin = new URL(env.WEB_URL).origin;

function isAllowed(method: string, path: string) {
  return (
    ALLOWED_ROUTES.has(`${method} ${path}`) ||
    (method === 'GET' && RESET_LINK.test(path))
  );
}

// Session tokens live only in the HttpOnly cookie, never in a body the page can read.
function withoutTokens(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutTokens);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'token')
        .map(([key, item]) => [key, withoutTokens(item)])
    );
  }
  return value;
}

function reply(status: number, body: string | null, headers = new Headers()) {
  headers.set('cache-control', 'private, no-store');
  return new Response(body, { status, headers });
}

function replyJson(status: number, message: string) {
  return reply(
    status,
    JSON.stringify({ message }),
    new Headers({ 'content-type': 'application/json' })
  );
}

/** Relays the allowed /api/auth/* requests to the api, same-origin for the browser. */
export async function proxyAuth(request: NextRequest) {
  const { method } = request;
  const path = request.nextUrl.pathname.slice('/api/auth'.length);

  if (!isAllowed(method, path))
    return replyJson(HTTP_STATUS.NOT_FOUND, 'Not found.');
  // Covers sign-in and sign-up too, which Better Auth only checks when a cookie is sent.
  if (method !== 'GET' && request.headers.get('origin') !== webOrigin) {
    return replyJson(HTTP_STATUS.FORBIDDEN, 'Untrusted origin.');
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `${env.API_URL}/api/auth${path}${request.nextUrl.search}`,
      {
        method,
        headers,
        body: method === 'GET' ? undefined : await request.arrayBuffer(),
        // Pass redirects to the browser with their cookies instead of following them here.
        redirect: 'manual',
        cache: 'no-store',
      }
    );
  } catch {
    return replyJson(
      HTTP_STATUS.BAD_GATEWAY,
      'The auth service is unreachable.'
    );
  }

  const responseHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append('set-cookie', cookie);
  }

  const text = await upstream.text();
  const isJson = upstream.headers
    .get('content-type')
    ?.includes('application/json');
  const body =
    text && isJson ? JSON.stringify(withoutTokens(JSON.parse(text))) : text;
  return reply(upstream.status, body || null, responseHeaders);
}
