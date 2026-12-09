import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import { env } from '../../src/shared/lib/env';
import { deleteMailsTo } from '../support/mailpit';

export type TestUser = { name: string; email: string; password: string };

type Fixtures = {
  /** Fresh credentials, not registered. Deleted after the test with its mail. */
  user: TestUser;
  /** `user`, already registered through the api; the browser has no session. */
  registeredUser: TestUser;
};

export const test = base.extend<Fixtures>({
  user: async ({ playwright, request, baseURL }, use) => {
    const user = {
      name: 'Web E2E',
      email: `web-e2e-${randomUUID()}@example.com`,
      // A test that changes the password must update it here, or cleanup can't sign in.
      password: 'first-password',
    };
    await use(user);

    // Cleanup goes through the api, like a user deleting their own account.
    // Better Auth refuses requests whose Origin is not a trusted web origin.
    const api = await playwright.request.newContext({
      baseURL: env.NEXT_PUBLIC_API_URL,
      extraHTTPHeaders: { Origin: baseURL! },
    });
    const { email, password } = user;
    const signIn = await api.post('/api/auth/sign-in/email', {
      data: { email, password },
    });
    // Not ok when the test never registered the user.
    if (signIn.ok()) {
      const res = await api.post('/api/auth/delete-user', {
        data: { password },
      });
      expect(res.ok()).toBe(true);
    }
    await api.dispose();
    // Plain context: Mailpit refuses writes that carry an Origin header.
    await deleteMailsTo(request, email);
  },

  registeredUser: async ({ user, playwright, baseURL }, use) => {
    const api = await playwright.request.newContext({
      baseURL: env.NEXT_PUBLIC_API_URL,
      extraHTTPHeaders: { Origin: baseURL! },
    });
    const res = await api.post('/api/auth/sign-up/email', { data: user });
    expect(res.ok()).toBe(true);
    await api.dispose();
    await use(user);
  },
});

export { expect };
