import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';

// The operator's command; the change applies to the account's next request.
const makeAdmin = (email: string) =>
  execFileSync(
    'pnpm',
    ['--filter', '@roll-bound/api', 'user:set-role:e2e', email, 'admin'],
    { stdio: 'ignore' }
  );

// Unique per run, so parallel tests never see each other's mounts.
const mountName = () => `E2E mount ${randomUUID().slice(0, 8)}`;

test.beforeEach(async ({ page, registeredUser }) => {
  makeAdmin(registeredUser.email);
  await signInTo(page, registeredUser);
});

test('MT1, MT3: adds a mount, which photographers then find, and refuses a repeated name', async ({
  page,
}) => {
  const name = mountName();
  await page.goto('/admin/mounts/new');
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Add mount' }).click();
  await expect(page).toHaveURL(/\/admin\/mounts\/[\w-]+\/edit$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    `Edit ${name}`
  );

  // The mount choice on a camera form lists it.
  await page.goto('/gear/cameras/new');
  await page.getByLabel('Interchangeable lens').check();
  await page.getByLabel('Mount').click();
  await expect(page.getByRole('option', { name })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto('/admin/mounts/new');
  await page.getByLabel('Name').fill(name.toUpperCase());
  await page.getByRole('button', { name: 'Add mount' }).click();
  await expect(
    page.getByText('A mount with this name already exists.')
  ).toBeVisible();
  await expect(
    page.getByText('Not saved. Check the marked fields.')
  ).toBeVisible();
});

test('renames a mount, says so beside Save, and deletes it', async ({
  page,
}) => {
  const name = mountName();
  await page.goto('/admin/mounts/new');
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Add mount' }).click();
  await expect(page).toHaveURL(/\/edit$/);

  const renamed = `${name} renamed`;
  await page.getByLabel('Name').fill(renamed);
  await expect(page.getByText('Unsaved changes')).toBeVisible();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(`Saved ${renamed}.`)).toBeVisible();

  await page.getByRole('button', { name: 'Delete mount' }).click();
  await expect(
    page.getByText(
      'This deletes the mount from every list. It cannot be undone.'
    )
  ).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL('/admin/mounts');
  await expect(page.getByText(`Deleted ${renamed}.`)).toBeVisible();
  await expect(page.getByRole('link', { name: renamed })).toHaveCount(0);
});

test('MT6: a mount that gear uses shows its count and cannot be deleted', async ({
  page,
}) => {
  const name = mountName();
  await page.goto('/admin/mounts/new');
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Add mount' }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const mountId = page.url().split('/').at(-2)!;

  await addCamera(page, { mountId });

  await page.goto('/admin/mounts');
  await page.getByLabel('Search mounts').fill(name);
  await page.getByRole('button', { name: 'Search' }).click();
  const row = page.getByRole('row', { name: new RegExp(name) });
  await expect(row).toContainText('1');
  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();

  await expect(
    page.getByText('Used by 1 camera or lens, so it cannot be deleted.')
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Delete', exact: true })
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('link', { name })).toBeVisible();
});

test('the page size and page are in the address, and the size can go back to the default', async ({
  page,
}) => {
  await page.goto('/admin/mounts?page=999');
  // More mounts than one page of 10: a page past the end shows the last one.
  await expect(page.getByText(/^Page \d+ of \d+$/)).toBeVisible();
  await page.getByRole('combobox', { name: 'Rows per page' }).click();
  await page.getByRole('option', { name: '20' }).click();
  await expect(page).toHaveURL(/size=20/);
  await expect(page).not.toHaveURL(/page=/);

  await page.getByRole('combobox', { name: 'Rows per page' }).click();
  await page.getByRole('option', { name: '10' }).click();
  await expect(page).not.toHaveURL(/size=/);
});
