import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { Camera } from '@roll-bound/contracts';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { addCamera, mountNamed } from '../gear/camera-actions';
import { addLens, signInTo } from '../gear/lens-actions';
import { read, write } from '../support/api';

// Mount matching, draft recovery and history, next to mount-gear.spec.ts.
const mountName = () => `E2E mount ${randomUUID().slice(0, 8)}`;

test.beforeEach(async ({ page, registeredUser }) => {
  setRole(registeredUser.email, 'admin');
  await signInTo(page, registeredUser);
});

async function addMount(page: Page, name = mountName()) {
  const id = randomUUID();
  await write(page, '/api/admin/mounts', { id, name, description: null });
  return { id, name };
}

async function addRoll(page: Page) {
  const stock = randomUUID();
  const roll = randomUUID();
  await write(page, '/api/film-stocks', {
    id: stock,
    brand: 'Ilford',
    name: 'HP5',
    formats: ['135'],
  });
  await write(page, '/api/film-rolls', {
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
  // An unknown camera mount lists every owned lens, none as the same mount.
  for (const model of ['Same', 'Similar', 'Unknown']) {
    await expect(
      page.getByRole('option', { name: `Match ${model}`, exact: true })
    ).toBeVisible();
  }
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
  await write(page, `/api/film-rolls/${roll}/actions`, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: camera.id,
    lensId: lens.id,
    loadedDate: null,
    shootingIso: null,
  });

  const renamed = `${mount.name} renamed`;
  await write(
    page,
    `/api/admin/mounts/${mount.id}`,
    { name: renamed, description: null, expectedVersion: 1 },
    'PUT'
  );

  await page.goto(`/film/rolls/${roll}`);
  await expect(
    page.getByText(mount.name, { exact: true }).first()
  ).toBeVisible();
  await expect(page.getByText(renamed)).toHaveCount(0);
  for (const gear of [`cameras/${camera.id}`, `lenses/${lens.id}`]) {
    await page.goto(`/gear/${gear}`);
    await expect(page.getByText(renamed).first()).toBeVisible();
  }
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

  await write(
    page,
    `/api/admin/mounts/${mount.id}?expectedVersion=1`,
    {},
    'DELETE'
  );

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
  expect(
    await read<Camera>(page, `/api/gear/cameras/${camera.id}`)
  ).toMatchObject({ format: '35mm', mountId: hasselblad.id });
  await page.goto(`/gear/cameras/${camera.id}`);
  await expect(page.getByText('Hasselblad V')).toBeVisible();
});
