import { logIn } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('logging in returns to the page that asked for it', async ({
  page,
  registeredUser: user,
}) => {
  await page.goto('/?from=bookmark');
  await expect(page).toHaveURL('/auth/login?next=%2F%3Ffrom%3Dbookmark');

  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('/?from=bookmark');
});

test('the register link keeps the page to return to', async ({ page }) => {
  await page.goto('/auth/login?next=%2F%3Ffrom%3Dbookmark');
  await page.getByRole('link', { name: 'Register' }).click();
  await expect(page).toHaveURL('/auth/register?next=%2F%3Ffrom%3Dbookmark');
});

for (const next of ['//example.com', '/\\example.com', 'https://example.com']) {
  test(`logging in with next=${next} stays on this site`, async ({
    page,
    registeredUser: user,
  }) => {
    await logIn(
      page,
      user.email,
      user.password,
      `/auth/login?next=${encodeURIComponent(next)}`
    );
    await expect(page).toHaveURL('/');
  });
}

test('a signed-in visitor skips the login, register and forgot-password pages', async ({
  page,
  registeredUser: user,
}) => {
  await logIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();

  for (const path of [
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
  }
  await page.goto('/auth/login?next=%2F%3Ffrom%3Dbookmark');
  await expect(page).toHaveURL('/?from=bookmark');
});
