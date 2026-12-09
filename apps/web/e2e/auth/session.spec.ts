import { expect, test } from './auth-fixtures';
import { logIn, sessionEmail } from './auth-actions';
import { env } from '../../src/shared/lib/env';

test('a visitor without a session is sent to log in', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/auth/login');
});

test('the session survives a reload, and sign-out ends it', async ({
  page,
  context,
  registeredUser: user,
}) => {
  await logIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();

  await page.reload();
  await expect(page.getByText(user.email)).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/auth/login');
  const cookies = await context.cookies();
  expect(cookies.some((c) => c.name.includes('session_token'))).toBe(false);
  expect(await sessionEmail(page)).toBeNull();

  await page.goto('/');
  await expect(page).toHaveURL('/auth/login');
});

test('a session revoked elsewhere signs the page out on focus', async ({
  page,
  playwright,
  baseURL,
  registeredUser: user,
}) => {
  await logIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();

  // Another device signs in and revokes every session of the user.
  const api = await playwright.request.newContext({
    baseURL: env.API_URL,
    extraHTTPHeaders: { Origin: baseURL! },
  });
  await api.post('/api/auth/sign-in/email', {
    data: { email: user.email, password: user.password },
  });
  expect((await api.post('/api/auth/revoke-sessions', { data: {} })).ok()).toBe(
    true
  );
  await api.dispose();

  // The tab coming back into view; Better Auth checks the session again.
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page).toHaveURL('/auth/login');
});

test('signing out in one tab signs out the other', async ({
  page,
  context,
  registeredUser: user,
}) => {
  await logIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByText(user.email)).toBeVisible();

  await other.getByRole('button', { name: 'Sign out' }).click();
  await expect(other).toHaveURL('/auth/login');
  await expect(page).toHaveURL('/auth/login');
});

test('signing in as another account in one tab switches the other when shown', async ({
  page,
  context,
  registeredUser: first,
  otherRegisteredUser: second,
}) => {
  await logIn(page, first.email, first.password);
  await expect(page.getByText(first.email)).toBeVisible();

  const other = await context.newPage();
  await logIn(other, second.email, second.password);
  await expect(other.getByText(second.email)).toBeVisible();

  // Better Auth signals sign-in to other tabs only when they come back into view.
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByText(second.email)).toBeVisible();
  await expect(page.getByText(first.email)).toHaveCount(0);
});
