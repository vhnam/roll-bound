import { signIn, waitForForm } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('signing in returns to the page that asked for it', async ({
  page,
  registeredUser: user,
}) => {
  await page.goto('/?from=bookmark');
  await expect(page).toHaveURL('/auth/sign-in?next=%2F%3Ffrom%3Dbookmark');
  await waitForForm(page);

  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/?from=bookmark');
});

test('the sign-up link keeps the page to return to', async ({ page }) => {
  await page.goto('/auth/sign-in?next=%2F%3Ffrom%3Dbookmark');
  await page.getByRole('link', { name: 'Sign up' }).click();
  await expect(page).toHaveURL('/auth/sign-up?next=%2F%3Ffrom%3Dbookmark');
});

for (const next of ['//example.com', '/\\example.com', 'https://example.com']) {
  test(`signing in with next=${next} stays on this site`, async ({
    page,
    registeredUser: user,
  }) => {
    await signIn(
      page,
      user.email,
      user.password,
      `/auth/sign-in?next=${encodeURIComponent(next)}`
    );
    await expect(page).toHaveURL('/');
  });
}

test('a signed-in visitor skips the sign-in, sign-up and forgot-password pages', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, user.password);
  await expect(page.getByText(user.email)).toBeVisible();

  for (const path of [
    '/auth/sign-in',
    '/auth/sign-up',
    '/auth/forgot-password',
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
  }
  await page.goto('/auth/sign-in?next=%2F%3Ffrom%3Dbookmark');
  await expect(page).toHaveURL('/?from=bookmark');
});
