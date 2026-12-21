import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { setAccountLanguage } from '../support/api';
import { sessionEmail, setRole, signIn } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('AC1, AC2, AC3: opens Account and changes the password', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await page.getByRole('button', { name: user.email }).click();
  await page.getByRole('menuitem', { name: 'Account' }).click();
  await expect(page).toHaveURL('/account');

  const current = page.getByLabel('Current password');
  const next = page.getByLabel('New password', { exact: true });
  const confirm = page.getByLabel('Confirm new password');
  const change = page.getByRole('button', { name: 'Change password' });

  await current.fill('wrong-password');
  await next.fill('second-password');
  await confirm.fill('second-password');
  await change.click();
  await expect(page.getByText('Your current password is wrong.')).toBeVisible();

  await current.fill(user.password);
  await change.click();
  await expect(page.getByText(/password is changed/)).toBeVisible();
  user.password = 'second-password';
  expect(await sessionEmail(page)).toBe(user.email);
});

test('AC7: keeps the chosen theme over a reload', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await page.goto('/account');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('the D key leaves the theme alone', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await page.goto('/account');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.locator('h1').click();
  await page.keyboard.press('d');
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('AC11: archives, and signing in restores', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await page.goto('/account');
  await page.getByRole('button', { name: 'Archive account' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Archive account' })
    .click();
  await expect(page.getByText(/account is archived/)).toBeVisible();
  expect(await sessionEmail(page)).toBeNull();

  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText(/account is restored/)).toBeVisible();

  // Said once.
  await page.reload();
  await expect(page.getByRole('button', { name: user.email })).toBeVisible();
  await expect(page.getByText(/account is restored/)).toHaveCount(0);
});

test('AC12: deletes the account with its password', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await page.goto('/account');
  await page.getByRole('button', { name: 'Delete account' }).click();
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('wrong-password');
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete account' })
    .click();
  await expect(page.getByText('Your password is wrong.')).toBeVisible();
  await expect(password).toBeFocused();
  await password.fill(user.password);
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete account' })
    .click();
  await expect(page.getByText('Your account is deleted.')).toBeVisible();

  await signIn(page, user.email, user.password);
  await expect(
    page.getByText('Your email or password is wrong.')
  ).toBeVisible();
});

test('AC14: an administrator is offered no Delete', async ({
  page,
  registeredUser: user,
}) => {
  setRole(user.email, 'admin');
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await page.goto('/admin/account');
  await expect(
    page.getByText(/Administrator accounts can’t be deleted/)
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Delete account' })
  ).toHaveCount(0);
});

test('LG1, LG3: the chosen language applies at once, survives a reload and follows the account', async ({
  page,
  browser,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  await page.goto('/account');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await expect(page.getByRole('heading', { name: 'Tài khoản' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tài khoản' })).toBeVisible();
  expect(await sessionEmail(page)).toBe(user.email);

  // Another device, set to English: the account's language wins once signed in.
  const other = await browser.newContext({ locale: 'en-US' });
  const device = await other.newPage();
  await signIn(device, user.email, user.password);
  await expect(device).toHaveURL('/');
  await device.goto('/account');
  await expect(device.locator('html')).toHaveAttribute('lang', 'vi');
  await other.close();
});

test('follows the browser language until a choice is made', async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: 'vi-VN' });
  const page = await context.newPage();
  await page.goto('/auth/sign-in');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await context.close();
});

test('the saved language reaches the user and admin workspaces and stays with its account', async ({
  browser,
  page,
  registeredUser: user,
  otherRegisteredUser: otherUser,
}) => {
  setRole(user.email, 'admin');
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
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
