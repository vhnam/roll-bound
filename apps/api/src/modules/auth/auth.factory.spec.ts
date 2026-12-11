import { Pool } from 'pg';

import { createAuth } from './auth.factory';

// Production-like env: Better Auth derives the cookie flags from an https URL.
vi.mock('#/core/config/env', () => ({
  env: {
    NODE_ENV: 'production',
    BETTER_AUTH_SECRET: 'x'.repeat(32),
    BETTER_AUTH_URL: 'https://app.example.com',
    BETTER_AUTH_TRUSTED_ORIGINS: ['https://app.example.com'],
    GOOGLE_CLIENT_ID: 'id.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'secret',
  },
}));

describe('createAuth session cookie on https', () => {
  it('is Secure, HttpOnly, SameSite=Lax, Path=/ and host-only', async () => {
    // Never connects: building the context reads no data.
    const auth = createAuth(new Pool(), { send: vi.fn() });
    const { name, attributes } = (await auth.$context).authCookies.sessionToken;

    expect(name).toBe('__Secure-better-auth.session_token');
    expect(attributes).toMatchObject({
      secure: true,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });
    expect(attributes.domain).toBeUndefined();
  });
});

describe('createAuth background tasks', () => {
  it('does not wait for them, so the reset email cannot slow the response', async () => {
    const auth = createAuth(new Pool(), { send: vi.fn() });
    const context = await auth.$context;

    // A task that never settles: awaiting it would time the test out.
    const neverSettles = new Promise<void>(() => {});
    await expect(
      context.runInBackgroundOrAwait(neverSettles)
    ).resolves.toBeUndefined();
  });
});
