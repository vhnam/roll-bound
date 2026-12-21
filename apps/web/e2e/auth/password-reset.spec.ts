import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { setAccountLanguage } from '../support/api';
import { readLinkFromMail, readSubjectFromMail } from '../support/mailpit';
import { signIn } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('forgot and reset password', async ({ page, registeredUser: user }) => {
  const oldPassword = user.password;
  const newPassword = 'second-password';

  await page.goto('/auth/sign-in');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page).toHaveURL('/auth/forgot-password');
  await page.getByLabel('Email').fill(user.email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(
    page.getByText(`If an account exists for ${user.email}`)
  ).toBeVisible();

  // The emailed link goes through the auth proxy to the api, which redirects back with a token.
  await page.goto(await readLinkFromMail(page.request, user.email));
  await expect(page).toHaveURL(/\/auth\/reset-password\?token=/);
  await page.getByLabel('New password').fill(newPassword);
  await page.getByLabel('Confirm password').fill('different-password');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page.getByText('Passwords do not match.')).toBeVisible();

  await page.getByLabel('Confirm password').fill(newPassword);
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page.getByText('Your password is changed')).toBeVisible();
  user.password = newPassword;

  await signIn(page, user.email, oldPassword);
  await expect(page.getByRole('alert')).toBeVisible();
  await signIn(page, user.email, newPassword);
  await expect(page).toHaveURL('/');
});

test('an invalid reset link asks for a new one', async ({ page }) => {
  await page.goto('/auth/reset-password?error=INVALID_TOKEN');
  await expect(
    page.getByText('This reset link is invalid or has expired.')
  ).toBeVisible();
  await page.getByRole('link', { name: 'Request a new link' }).click();
  await expect(page).toHaveURL('/auth/forgot-password');
});

// LG2 without a chosen language: the proxy forwards the browser's Accept-Language to the api.
test('the reset email follows the language of the browser', async ({
  browser,
  request,
  registeredUser: user,
}) => {
  const context = await browser.newContext({ locale: 'vi-VN' });
  const page = await context.newPage();

  await page.goto('/auth/forgot-password');
  await page.getByLabel('Email').fill(user.email);
  await page
    .getByRole('button', { name: vi.auth.forgotPassword.submit })
    .click();

  expect(await readSubjectFromMail(request, user.email)).toBe(
    // cspell:disable-next-line
    'Đặt lại mật khẩu Rollbound'
  );
  await context.close();
});

test('the reset email follows the saved language over the browser language', async ({
  browser,
  page,
  request,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await setAccountLanguage(page, 'vi');

  // A signed-out browser that asks for English.
  const context = await browser.newContext({ locale: 'en-US' });
  const signedOut = await context.newPage();
  await signedOut.goto(new URL('/auth/forgot-password', page.url()).href);
  await signedOut.getByLabel('Email').fill(user.email);
  await signedOut.getByRole('button', { name: 'Send reset link' }).click();

  expect(await readSubjectFromMail(request, user.email)).toBe(
    // cspell:disable-next-line
    'Đặt lại mật khẩu Rollbound'
  );
  await context.close();
});
