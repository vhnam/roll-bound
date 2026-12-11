import { NextResponse, type NextRequest } from 'next/server';

import { REQUEST_PATH_HEADER } from '#/shared/constants/request-headers.constants';

/**
 * Tells Server Components which path was requested, so requireSessionUser can
 * send the visitor back to it after signing in. No auth check here: the pages
 * check the session themselves.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  // Always overwritten, so a client cannot choose the value.
  headers.set(
    REQUEST_PATH_HEADER,
    request.nextUrl.pathname + request.nextUrl.search
  );
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Pages only: not the auth proxy, Next's assets or files in public/.
  matcher: ['/((?!api/|_next/static|_next/image|.*\\..*).*)'],
};
