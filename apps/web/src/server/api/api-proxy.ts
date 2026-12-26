import 'server-only';
import type { NextRequest } from 'next/server';

import { env } from '#/server/env';

import { HTTP_STATUS } from '#/shared/constants/http-status.constants';

// The account, gear and admin mount routes the web app uses; anything else answers 404 without reaching the api.
const ALLOWED_PATH =
  /^\/api\/(?:account\/(?:password|archive|language)|mounts|(?:film-stocks(?:\/[\w-]+)?|film-rolls(?:\/[\w-]+(?:\/actions)?)?)|labs(?:\/[\w-]+(?:\/preference)?)?|scanners(?:\/[\w-]+)?|lab-receipts(?:\/[\w-]+)?|admin\/(?:mounts(?:\/[\w-]+)?|film-stocks(?:\/[\w-]+)?|labs(?:\/[\w-]+)?|scanners(?:\/[\w-]+)?)|gear\/(?:cameras(?:\/[\w-]+(?:\/sessions)?)?|lenses(?:\/[\w-]+)?))$/;
// The api checks the origin of writes itself (TrustedOriginGuard), so it is forwarded.
const FORWARDED_REQUEST_HEADERS = [
  'cookie',
  'content-type',
  'origin',
  'user-agent',
];
const METHODS_WITHOUT_BODY = new Set(['GET', 'HEAD', 'DELETE']);

function replyError(status: number, code: string, message: string) {
  return Response.json(
    { code, message },
    { status, headers: { 'cache-control': 'private, no-store' } }
  );
}

/** Relays /api/account/*, /api/gear/* and /api/mounts to the api, same-origin for the browser. */
export async function proxyApi(request: NextRequest) {
  const { method, nextUrl } = request;
  if (!ALLOWED_PATH.test(nextUrl.pathname)) {
    return replyError(HTTP_STATUS.NOT_FOUND, 'NOT_FOUND', 'Not found.');
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `${env.API_URL}${nextUrl.pathname}${nextUrl.search}`,
      {
        method,
        headers,
        body: METHODS_WITHOUT_BODY.has(method)
          ? undefined
          : await request.arrayBuffer(),
        redirect: 'manual',
        cache: 'no-store',
      }
    );
  } catch {
    // Not a code of the gear contract, so the browser treats the result as unknown.
    return replyError(
      HTTP_STATUS.BAD_GATEWAY,
      'API_UNREACHABLE',
      'The api is unreachable.'
    );
  }

  const responseHeaders = new Headers({ 'cache-control': 'private, no-store' });
  const contentType = upstream.headers.get('content-type');
  if (contentType) responseHeaders.set('content-type', contentType);
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
