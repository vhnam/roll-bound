import { signIn, sessionEmail } from './auth-actions';
import { expect, test } from './auth-fixtures';

test('sign-in rejects a wrong password, then accepts the right one', async ({
  page,
  registeredUser: user,
}) => {
  await signIn(page, user.email, 'wrong-password');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL('/auth/sign-in');

  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL('/');
  expect(await sessionEmail(page)).toBe(user.email);
});
