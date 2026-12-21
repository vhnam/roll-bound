import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera, mountNamed } from '../gear/camera-actions';
import { addLens, signInTo } from '../gear/lens-actions';

// Release checks for Mounts (MVP 13): gaps next to mount-gear.spec.ts.
const makeAdmin = (email: string) =>
  execFileSync(
    'pnpm',
    ['--filter', '@roll-bound/api', 'user:set-role:e2e', email, 'admin'],
    { stdio: 'ignore' }
  );

const mountName = () => `E2E mount ${randomUUID().slice(0, 8)}`;

test.beforeEach(async ({ page, registeredUser }) => {
  makeAdmin(registeredUser.email);
  await signInTo(page, registeredUser);
});

async function send(
  page: Page,
  method: 'post' | 'put',
  path: string,
  data: object
) {
  const res = await page.request[method](path, {
    data,
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(res.ok()).toBe(true);
}

async function addMount(page: Page, name = mountName()) {
  const id = randomUUID();
  await send(page, 'post', '/api/admin/mounts', {
    id,
    name,
    description: null,
  });
  return { id, name };
}

async function addRoll(page: Page) {
  const stock = randomUUID();
  const roll = randomUUID();
  await send(page, 'post', '/api/film-stocks', {
    id: stock,
    brand: 'Ilford',
    name: 'HP5',
    formats: ['135'],
  });
  await send(page, 'post', '/api/film-rolls', {
    ids: [roll],
    filmStockId: stock,
    format: '135',
  });
  return roll;
}

test('MT7, MT8: only the same known mount matches, with the caveat; Unknown mount matches nothing', async ({
  page,
}) => {
  const roll = await addRoll(page);
  const mount = await addMount(page);
  // A similar name and the same maker must not match.
  const similar = await addMount(page, `${mount.name} II`);
  const matching = await addLens(page, {
    brand: 'Match',
    model: 'Same',
    mountId: mount.id,
  });
  await addLens(page, {
    brand: 'Match',
    model: 'Similar',
    mountId: similar.id,
  });
  await addLens(page, { brand: 'Match', model: 'Unknown', mountId: null });
  await addCamera(page, { model: 'Known', mountId: mount.id });
  await addCamera(page, { model: 'Mystery', mountId: null });

  await page.goto(`/film/rolls/${roll}`);
  await page.getByRole('button', { name: 'Load roll' }).click();
  await page.getByLabel('Camera').click();
  await page.getByRole('option', { name: 'Nikon Known' }).click();
  await page.getByLabel('Lens (optional)').click();
  await expect(
    page.getByRole('option', {
      name: `${matching.brand} ${matching.model} — Same mount`,
    })
  ).toBeVisible();
  await expect(
    page.getByRole('option', { name: /Similar|Unknown/ })
  ).toHaveCount(0);
  await expect(page.getByText(/The same mount usually fits/)).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByLabel('Camera').click();
  await page.getByRole('option', { name: 'Nikon Mystery' }).click();
  await page.getByLabel('Lens (optional)').click();
  await expect(page.getByRole('option', { name: /Same mount/ })).toHaveCount(0);
  await expect(page.getByText(/The same mount usually fits/)).toHaveCount(0);
});

test('MT4: a recorded roll keeps the old mount name after a rename, gear shows the new one', async ({
  page,
}) => {
  const roll = await addRoll(page);
  const mount = await addMount(page);
  const camera = await addCamera(page, { mountId: mount.id });
  const lens = await addLens(page, { mountId: mount.id });
  await send(page, 'post', `/api/film-rolls/${roll}/actions`, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: camera.id,
    lensId: lens.id,
    loadedDate: null,
    shootingIso: null,
  });

  const renamed = `${mount.name} renamed`;
  await send(page, 'put', `/api/admin/mounts/${mount.id}`, {
    name: renamed,
    description: null,
    expectedVersion: 1,
  });

  await page.goto(`/film/rolls/${roll}`);
  await expect(page.getByText(mount.name, { exact: true })).toHaveCount(2);
  await expect(page.getByText(renamed)).toHaveCount(0);
  await page.goto(`/gear/cameras/${camera.id}`);
  await expect(page.getByText(renamed)).toBeVisible();
});

test('MT12: the camera form keeps its draft when its mount was removed', async ({
  page,
}) => {
  const mount = await addMount(page);
  await page.goto('/gear/cameras/new');
  await page.getByLabel('Brand').fill('Draft');
  await page.getByLabel('Model').fill('Kept');
  await page.getByLabel('Interchangeable lens').check();
  const picker = page.getByRole('combobox', { name: 'Mount' });
  await picker.fill(mount.name);
  await page.getByRole('option', { name: mount.name }).click();

  const res = await page.request.delete(
    `/api/admin/mounts/${mount.id}?expectedVersion=1`,
    { headers: { Origin: new URL(page.url()).origin } }
  );
  expect(res.ok()).toBe(true);

  await page.getByRole('button', { name: 'Add camera' }).click();
  await expect(
    page.getByText('This mount was removed. Choose another.')
  ).toBeVisible();
  await expect(page.getByLabel('Model')).toHaveValue('Kept');
});

test('MT6: gear that starts using a mount after the list loaded turns Delete into the in-use dialog', async ({
  page,
}) => {
  const mount = await addMount(page);
  await page.goto(`/admin/mounts?search=${encodeURIComponent(mount.name)}`);
  const row = page.getByRole('row', { name: new RegExp(mount.name) });
  await expect(row).toBeVisible();

  await addLens(page, { mountId: mount.id });

  await row.getByRole('button', { name: `Actions for ${mount.name}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(
    page.getByText('Used by 1 camera or lens, so it cannot be deleted.')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('link', { name: mount.name })).toBeVisible();
});

test('MT9: a mount made for medium format saves on a 35mm camera', async ({
  page,
}) => {
  const hasselblad = await mountNamed(page, 'Hasselblad V');
  const camera = await addCamera(page, {
    model: 'Odd pairing',
    format: '35mm',
    mountId: hasselblad.id,
  });
  await page.goto(`/gear/cameras/${camera.id}`);
  await expect(page.getByText('Hasselblad V')).toBeVisible();
});
