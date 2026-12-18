import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { addLens, signInTo } from '../gear/lens-actions';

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

/** Adds a mount through the admin api, as the signed-in administrator. */
async function addMount(page: Page, name = mountName()) {
  const id = randomUUID();
  const res = await page.request.post('/api/admin/mounts', {
    data: { id, name, description: null },
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(res.ok()).toBe(true);
  return { id, name };
}

test('MT3: a missing name names the field and writes nothing', async ({
  page,
}) => {
  await page.goto('/admin/mounts/new');
  await page.getByRole('button', { name: 'Add mount' }).click();
  await expect(page.getByText('Enter the mount name.')).toBeVisible();
  await expect(page).toHaveURL('/admin/mounts/new');
});

test('MT4: a renamed mount shows its new name on gear', async ({ page }) => {
  const mount = await addMount(page);
  const camera = await addCamera(page, { mountId: mount.id });

  await page.goto(`/admin/mounts/${mount.id}/edit`);
  const renamed = `${mount.name} renamed`;
  await page.getByLabel('Name').fill(renamed);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(`Saved ${renamed}.`)).toBeVisible();

  await page.goto(`/gear/cameras/${camera.id}`);
  await expect(page.getByText(renamed)).toBeVisible();
});

test('MT5: Cancel keeps a mount that no gear uses', async ({ page }) => {
  const mount = await addMount(page);
  await page.goto(`/admin/mounts?search=${encodeURIComponent(mount.name)}`);
  await page.getByRole('button', { name: `Actions for ${mount.name}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('link', { name: mount.name })).toBeVisible();
});

test('MT8, MT11: a built-in lens camera and an Unknown mount camera save, and Unknown mount shows', async ({
  page,
}) => {
  await addCamera(page, {
    brand: 'Canon',
    model: 'Canonet',
    lensType: 'fixed',
    mountId: null,
    builtInLens: {
      name: 'Canon 40mm',
      focalMinMm: 40,
      focalMaxMm: 40,
      maxApertureWide: 1.7,
      maxApertureTele: null,
      apertures: [],
      serialNumber: null,
    },
  });
  await addCamera(page, { brand: 'Zenit', model: 'E', mountId: null });
  await addLens(page, { brand: 'Helios', model: '44-2', mountId: null });

  await page.goto('/gear/cameras');
  await expect(page.getByRole('row', { name: /Zenit E/ })).toContainText(
    'Unknown mount'
  );
  await page.goto('/gear/lenses');
  await expect(page.getByRole('row', { name: /Helios 44-2/ })).toContainText(
    'Unknown mount'
  );
});

test('MT10: the mount filter narrows lenses', async ({ page }) => {
  const mount = await addMount(page);
  await addLens(page, { brand: 'Filtered', model: 'In', mountId: mount.id });
  await addLens(page, { brand: 'Filtered', model: 'Out', mountId: null });

  await page.goto('/gear/lenses');
  await page.getByRole('combobox', { name: 'Mount: All' }).click();
  await page.getByRole('option', { name: mount.name }).click();
  await expect(page.getByRole('link', { name: 'Filtered In' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Filtered Out' })).toBeHidden();
});

test('MT12: a mount removed meanwhile is refused, keeps the draft and leaves the list', async ({
  page,
}) => {
  const mount = await addMount(page);
  await page.goto('/gear/lenses/new');
  await page.getByLabel('Brand').fill('Draft');
  await page.getByLabel('Model').fill('Kept');
  await page.getByLabel('Focal length (mm)').fill('50');
  await page.getByLabel('Maximum aperture').fill('1.8');
  const picker = page.getByRole('combobox', { name: 'Mount' });
  await picker.fill(mount.name);
  await page.getByRole('option', { name: mount.name }).click();

  // An administrator deletes it after the form loaded its list.
  const res = await page.request.delete(
    `/api/admin/mounts/${mount.id}?expectedVersion=1`,
    { headers: { Origin: new URL(page.url()).origin } }
  );
  expect(res.ok()).toBe(true);

  await page.getByRole('button', { name: 'Add lens' }).click();
  await expect(
    page.getByText('This mount was removed. Choose another.')
  ).toBeVisible();
  await expect(page.getByLabel('Model')).toHaveValue('Kept');

  await picker.fill(mount.name);
  await expect(page.getByRole('option', { name: mount.name })).toHaveCount(0);
});
