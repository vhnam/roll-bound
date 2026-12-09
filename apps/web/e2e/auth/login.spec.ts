import { expect, test } from './auth-fixtures';
import { logIn, sessionEmail } from './auth-actions';

test('login rejects a wrong password, then accepts the right one', async ({
  page,
  registeredUser: user,
}) => {
  await logIn(page, user.email, 'wrong-password');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL('/auth/login');

  await logIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  expect(await sessionEmail(page)).toBe(user.email);
});
