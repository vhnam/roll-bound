import { randomUUID } from 'node:crypto';

import {
  test as base,
  expect,
  type APIRequestContext,
  type PlaywrightWorkerArgs,
} from '@playwright/test';

import { env } from '#/server/env';

import { deleteMailsTo } from '../support/mailpit';
import { setRole } from './auth-actions';

export type TestUser = { name: string; email: string; password: string };

type Fixtures = {
  /** Fresh credentials, not registered. Deleted after the test with its mail. */
  user: TestUser;
  /** `user`, already registered through the api; the browser has no session. */
  registeredUser: TestUser;
  /** A second registered user, for account switching. */
  otherRegisteredUser: TestUser;
};

const newUser = (): TestUser => ({
  name: 'Web E2E',
  email: `web-e2e-${randomUUID()}@example.com`,
  // A test that changes the password must update it here, or cleanup can't sign in.
  password: 'first-password',
});

// Straight to the api, not through the web app's proxy.
// Better Auth refuses requests whose Origin is not a trusted web origin.
const apiContext = (
  playwright: PlaywrightWorkerArgs['playwright'],
  origin: string
) =>
  playwright.request.newContext({
    baseURL: env.API_URL,
    extraHTTPHeaders: { Origin: origin },
  });

async function signUp(api: APIRequestContext, user: TestUser) {
  const res = await api.post('/api/auth/sign-up/email', { data: user });
  expect(res.ok()).toBe(true);
}

// Like a user deleting their own account.
async function deleteUser(
  api: APIRequestContext,
  { email, password }: TestUser
) {
  const signIn = await api.post('/api/auth/sign-in/email', {
    data: { email, password },
  });
  // Not ok when the test never registered the user.
  if (signIn.ok()) {
    const remove = () =>
      api.post('/api/auth/delete-user', { data: { password } });
    let res = await remove();
    // A test that made the user an administrator: only the operator can undo that.
    if (res.status() === 403) {
      setRole(email, 'user');
      res = await remove();
    }
    expect(res.ok()).toBe(true);
  }
}

export const test = base.extend<Fixtures>({
  user: async ({ playwright, request, baseURL }, use) => {
    const user = newUser();
    await use(user);

    const api = await apiContext(playwright, baseURL!);
    await deleteUser(api, user);
    await api.dispose();
    // Plain context: Mailpit refuses writes that carry an Origin header.
    await deleteMailsTo(request, user.email);
  },

  registeredUser: async ({ user, playwright, baseURL }, use) => {
    const api = await apiContext(playwright, baseURL!);
    await signUp(api, user);
    await api.dispose();
    await use(user);
  },

  otherRegisteredUser: async ({ playwright, baseURL }, use) => {
    const user = newUser();
    const api = await apiContext(playwright, baseURL!);
    await signUp(api, user);
    await api.dispose();
    await use(user);

    const cleanup = await apiContext(playwright, baseURL!);
    await deleteUser(cleanup, user);
    await cleanup.dispose();
  },
});

export { expect };
