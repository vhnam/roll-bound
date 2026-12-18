import { expect, test } from '@playwright/test';

import { LANGUAGE_COOKIE } from '#/shared/constants/language.constants';

import vi from '#/i18n/messages/vi.json' with { type: 'json' };

test('signed-out screens use the language remembered in the browser', async ({
  browser,
  baseURL,
}) => {
  // The browser asks for English, but the last language used here was Vietnamese.
  const context = await browser.newContext({ locale: 'en-US' });
  await context.addCookies([
    { name: LANGUAGE_COOKIE, value: 'vi', url: baseURL ?? 'http://localhost' },
  ]);
  const page = await context.newPage();

  await page.goto('/auth/sign-in');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(
    page.getByRole('heading', { name: vi.auth.signIn.title })
  ).toBeVisible();
  await page
    .getByRole('button', { name: vi.auth.signIn.title, exact: true })
    .click();
  await expect(page.getByText(vi.auth.validation.emailInvalid)).toBeVisible();
  await expect(
    page.getByText(vi.auth.validation.passwordRequired)
  ).toBeVisible();

  await page.getByLabel('Email').fill('nobody@example.com');
  await page
    .getByLabel(vi.auth.signIn.password, { exact: true })
    .fill('wrong-password');
  await page
    .getByRole('button', { name: vi.auth.signIn.title, exact: true })
    .click();
  await expect(page.getByRole('alert')).toContainText(
    vi.errors.INVALID_EMAIL_OR_PASSWORD
  );

  await page.goto('/auth/sign-up');
  await expect(
    page.getByRole('heading', { name: vi.auth.signUp.title })
  ).toBeVisible();
  await page
    .getByRole('button', { name: vi.auth.signUp.title, exact: true })
    .click();
  await expect(page.getByText(vi.auth.validation.nameRequired)).toBeVisible();

  await page.goto('/auth/forgot-password');
  await expect(
    page.getByRole('heading', { name: vi.auth.forgotPassword.title })
  ).toBeVisible();

  await page.goto('/auth/reset-password');
  await expect(page.getByText(vi.auth.resetPassword.invalid)).toBeVisible();
  await context.close();
});

test('without a remembered language the browser decides', async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  await page.goto('/auth/sign-in');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await context.close();
});
