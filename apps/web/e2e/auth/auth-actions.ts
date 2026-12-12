import { execFileSync } from 'node:child_process';

import type { Page } from '@playwright/test';

import type { TestUser } from './auth-fixtures';

/** Waits for the page's scripts: text typed before they run is wiped when the form takes over. */
export const waitForForm = (page: Page) => page.waitForLoadState('networkidle');

export async function signUp(page: Page, user: TestUser) {
  await page.goto('/auth/sign-up');
  await waitForForm(page);
  await page.getByLabel('Name').fill(user.name);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByLabel('Confirm password').fill(user.password);
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
}

/** Signs in from `path`, a sign-in URL that may carry `?next=`. */
export async function signIn(
  page: Page,
  email: string,
  password: string,
  path = '/auth/sign-in'
) {
  await page.goto(path);
  await waitForForm(page);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

/** The email of the session the browser holds, read through the web app's auth proxy. */
export async function sessionEmail(page: Page): Promise<string | null> {
  const res = await page.request.get('/api/auth/get-session');
  return (await res.json())?.user.email ?? null;
}

/** Signs out through the account menu in the sidebar footer. */
export async function signOut(page: Page, email: string) {
  await page.getByRole('button', { name: email }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
}

/** The operator's command; the change applies to the account's next request. */
export const setRole = (email: string, role: 'user' | 'admin') =>
  execFileSync(
    'pnpm',
    ['--filter', '@roll-bound/api', 'user:set-role:e2e', email, role],
    { stdio: 'ignore' }
  );
