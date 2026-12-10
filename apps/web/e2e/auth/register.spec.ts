import { register, sessionEmail } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('register signs the user in', async ({ page, user }) => {
  await register(page, user);
  await expect(page).toHaveURL('/');
  expect(await sessionEmail(page)).toBe(user.email);
});

test('register validates the form before calling the api', async ({ page }) => {
  await page.goto('/auth/register');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByLabel('Confirm password').fill('different');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByText('Enter your name.')).toBeVisible();
  await expect(page.getByText('Enter a valid email.')).toBeVisible();
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
  await expect(page.getByText('Passwords do not match.')).toBeVisible();
  await expect(page).toHaveURL('/auth/register');
});
