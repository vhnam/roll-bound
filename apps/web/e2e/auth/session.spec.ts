import { env } from '../../src/shared/lib/env';
import { signIn, sessionEmail, signOut } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('a visitor without a session is sent to sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/auth/sign-in');
});

test('the session survives a reload, and sign-out ends it', async ({
  page,
  context,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();

  await page.reload();
  await expect(page.getByText(user.email)).toBeVisible();

  await signOut(page, user.email);
  await expect(page).toHaveURL('/auth/sign-in');
  const cookies = await context.cookies();
  expect(cookies.some((cookie) => cookie.name.includes('session_token'))).toBe(
    false
  );
  expect(await sessionEmail(page)).toBeNull();

  await page.goto('/');
  await expect(page).toHaveURL('/auth/sign-in');
});

test('a session revoked elsewhere signs the page out on focus', async ({
  page,
  playwright,
  baseURL,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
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
  await expect(page).toHaveURL('/auth/sign-in');
});

test('signing out in one tab signs out the other', async ({
  page,
  context,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByText(user.email)).toBeVisible();

  await signOut(other, user.email);
  await expect(other).toHaveURL('/auth/sign-in');
  await expect(page).toHaveURL('/auth/sign-in');
});

test('a session switched to another account switches the page when shown', async ({
  page,
  baseURL,
  registeredUser: first,
  otherRegisteredUser: second,
}) => {
  await signIn(page, first.email, first.password);
  await expect(page.getByText(first.email)).toBeVisible();

  // Another tab signs in as someone else. The sign-in page now sends signed-in
  // visitors home, so it signs in through the auth proxy, sharing the cookies.
  const res = await page.request.post('/api/auth/sign-in/email', {
    data: { email: second.email, password: second.password },
    headers: { Origin: baseURL! },
  });
  expect(res.ok()).toBe(true);

  // Better Auth checks the session again when the tab comes back into view.
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByText(second.email)).toBeVisible();
  await expect(page.getByText(first.email)).toHaveCount(0);
});
