import type { Page } from '@playwright/test';

import type { TestUser } from './auth-fixtures';

export async function register(page: Page, user: TestUser) {
  await page.goto('/auth/register');
  await page.getByLabel('Name').fill(user.name);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByLabel('Confirm password').fill(user.password);
  await page.getByRole('button', { name: 'Register', exact: true }).click();
}

/** Logs in from `path`, a login URL that may carry `?next=`. */
export async function logIn(
  page: Page,
  email: string,
  password: string,
  path = '/auth/login'
) {
  await page.goto(path);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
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
