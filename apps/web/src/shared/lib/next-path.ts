/** Where to go after signing in: a same-origin path from `?next=`, otherwise "/". */
export function safeNextPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  // "//host" and "/\host" are protocol-relative: they point at another site.
  const url = new URL(value, 'http://same.origin');
  if (url.origin !== 'http://same.origin') return '/';
  return url.pathname + url.search;
}

/** `path`, carrying `next` along unless it is the default "/". */
export function withNext(path: string, next: string) {
  return next === '/' ? path : `${path}?next=${encodeURIComponent(next)}`;
}
