import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

test('WS1: a new account is a user with no admin access', async ({ page }) => {
  await expect(page.getByText('Analog Film Tracker')).toBeVisible();
  await expect(page.getByText('Admin')).toHaveCount(0);

  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Page not found' })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Go to Home' })).toBeVisible();
});

test('WS3, WS4: a promoted account switches workspaces without signing in again', async ({
  page,
  registeredUser,
}) => {
  setRole(registeredUser.email, 'admin');
  await page.goto('/');
  await expect(page.getByText('My workspace')).toBeVisible();

  await page.getByRole('button', { name: /My workspace/ }).click();
  await expect(page.getByText('Workspaces')).toBeVisible();
  await page.getByRole('menuitem', { name: 'Admin' }).click();
  await expect(page).toHaveURL('/admin');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Admin');
  await expect(page.getByRole('link', { name: 'Cameras' })).toHaveCount(0);

  await page.getByRole('button', { name: /Admin/ }).first().click();
  await page.getByRole('menuitem', { name: 'My workspace' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: 'Cameras' })).toBeVisible();

  // Collapsed, the header is the logo alone, and it opens the same menu.
  await page.getByRole('button', { name: 'Toggle Sidebar' }).first().click();
  await expect(page.getByText('My workspace')).toBeHidden();
  await page.getByRole('button', { name: 'Rollbound logo' }).click();
  await page.getByRole('menuitem', { name: 'Admin' }).click();
  await expect(page).toHaveURL('/admin');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Admin');
});

test('WS8: a demoted administrator gets "not found" on the next admin address', async ({
  page,
  registeredUser,
}) => {
  setRole(registeredUser.email, 'admin');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Admin');

  setRole(registeredUser.email, 'user');
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Page not found' })
  ).toBeVisible();
});

test('WS12: saving an admin form after demotion shows "not found"', async ({
  page,
  registeredUser,
}) => {
  setRole(registeredUser.email, 'admin');
  await page.goto('/admin/mounts/new');
  await page.getByLabel('Name').fill(`E2E mount ${registeredUser.email}`);

  setRole(registeredUser.email, 'user');
  await page.getByRole('button', { name: 'Add mount' }).click();

  await expect(
    page.getByRole('heading', { name: 'Page not found' })
  ).toBeVisible();
});
