import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { signInTo } from '../gear/lens-actions';
import { setAccountLanguage } from '../support/api';
import { readSubjectFromMail } from '../support/mailpit';
import { signIn, setRole } from './auth-actions';
import { expect, test } from './auth-fixtures';

// Release checks for Language (MVP 14): gaps next to account.spec.ts and password-reset.spec.ts.
test('the reset email follows the saved language over the browser language', async ({
  browser,
  page,
  request,
  registeredUser: user,
}) => {
  await signInTo(page, user);
  await setAccountLanguage(page, 'vi');

  // A signed-out browser that asks for English.
  const context = await browser.newContext({ locale: 'en-US' });
  const signedOut = await context.newPage();
  await signedOut.goto(new URL('/auth/forgot-password', page.url()).href);
  await signedOut.getByLabel('Email').fill(user.email);
  await signedOut.getByRole('button', { name: 'Send reset link' }).click();

  expect(await readSubjectFromMail(request, user.email)).toBe(
    // cspell:disable-next-line -- Vietnamese subject
    'Đặt lại mật khẩu Rollbound'
  );
  await context.close();
});

test('the saved language reaches the user and admin workspaces and stays with its account', async ({
  browser,
  page,
  registeredUser: user,
  otherRegisteredUser: otherUser,
}) => {
  setRole(user.email, 'admin');
  await signInTo(page, user);
  await setAccountLanguage(page, 'vi');
  await page.goto('/film/rolls');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page).toHaveTitle(`${vi.meta.filmRolls} · Rollbound`);
  await page.goto('/admin/mounts');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page).toHaveTitle(`${vi.adminMeta.mounts} · Rollbound`);

  // Another account on a browser asking for English is not affected.
  const context = await browser.newContext({ locale: 'en-US' });
  const otherPage = await context.newPage();
  await signIn(otherPage, otherUser.email, otherUser.password);
  await expect(otherPage).toHaveURL('/');
  await expect(otherPage.locator('html')).toHaveAttribute('lang', 'en');
  await context.close();
});
