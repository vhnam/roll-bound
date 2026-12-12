import { env } from '#/server/env';

import { expect, test } from './auth-fixtures';

test('the auth proxy keeps tokens in an HttpOnly cookie, out of bodies', async ({
  request,
  baseURL,
  registeredUser: { email, password },
}) => {
  const signIn = await request.post('/api/auth/sign-in/email', {
    data: { email, password },
    headers: { Origin: baseURL! },
  });
  expect(signIn.status()).toBe(200);
  expect(signIn.headers()['cache-control']).toBe('private, no-store');
  const body = await signIn.json();
  expect(body.user.email).toBe(email);
  expect(JSON.stringify(body)).not.toContain('"token"');

  const cookie = signIn
    .headersArray()
    .find(
      ({ name, value }) =>
        name.toLowerCase() === 'set-cookie' && value.includes('session_token=')
    )?.value;
  expect(cookie).toMatch(/;\s*HttpOnly/i);
  expect(cookie).toMatch(/;\s*SameSite=Lax/i);
  expect(cookie).toMatch(/;\s*Path=\//i);
  // Host-only: the cookie stays on the web app's host.
  expect(cookie).not.toMatch(/;\s*Domain=/i);

  // The request context keeps the cookie, like the browser would.
  const session = await request.get('/api/auth/get-session');
  expect(session.headers()['cache-control']).toBe('private, no-store');
  const sessionBody = await session.json();
  expect(sessionBody.user.email).toBe(email);
  expect(JSON.stringify(sessionBody)).not.toContain('"token"');
});

test('the auth proxy forwards every cookie the api sets on sign-out', async ({
  request,
  playwright,
  baseURL,
  registeredUser: { email, password },
}) => {
  const cookieNames = (headers: { name: string; value: string }[]) =>
    headers
      .filter(({ name }) => name.toLowerCase() === 'set-cookie')
      .map(({ value }) => value.slice(0, value.indexOf('=')))
      .sort((first, second) => first.localeCompare(second));
  const origin = { Origin: baseURL! };

  // Straight to the api, for the reference list.
  const api = await playwright.request.newContext({
    baseURL: env.API_URL,
    extraHTTPHeaders: origin,
  });
  await api.post('/api/auth/sign-in/email', { data: { email, password } });
  const direct = await api.post('/api/auth/sign-out', { data: {} });
  await api.dispose();

  await request.post('/api/auth/sign-in/email', {
    data: { email, password },
    headers: origin,
  });
  const proxied = await request.post('/api/auth/sign-out', {
    data: {},
    headers: origin,
  });

  expect(proxied.status()).toBe(200);
  expect(cookieNames(direct.headersArray()).length).toBeGreaterThan(1);
  expect(cookieNames(proxied.headersArray())).toEqual(
    cookieNames(direct.headersArray())
  );
  const sessionCookie = proxied
    .headersArray()
    .find(({ value }) => value.includes('session_token='))?.value;
  expect(sessionCookie).toMatch(/Max-Age=0/i);
});

test('the auth proxy refuses untrusted origins and unlisted routes', async ({
  request,
  baseURL,
}) => {
  const data = { email: 'nobody@example.com', password: 'whatever-pass' };

  const untrusted: Record<string, string>[] = [
    { Origin: 'https://evil.example' },
    {},
  ];
  for (const headers of untrusted) {
    const res = await request.post('/api/auth/sign-in/email', {
      data,
      headers,
    });
    expect(res.status()).toBe(403);
  }

  // Served by the api, not exposed by the web app: the profile is read only.
  const updateUser = await request.post('/api/auth/update-user', {
    data: { name: 'Someone else' },
    headers: { Origin: baseURL! },
  });
  expect(updateUser.status()).toBe(404);
});
