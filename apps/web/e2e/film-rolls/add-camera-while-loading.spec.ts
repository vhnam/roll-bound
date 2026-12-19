import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { signIn, signOut } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { addLens, signInTo } from '../gear/lens-actions';
import { write } from '../support/api';

/** A 135 roll in stock, for the signed-in account. */
async function addRoll(page: Page) {
  const stock = randomUUID();
  const roll = randomUUID();
  await write(page, '/api/film-stocks', {
    id: stock,
    brand: 'Ilford',
    name: `HP5 ${stock.slice(0, 8)}`,
    formats: ['135'],
  });
  await write(page, '/api/film-rolls', {
    ids: [roll],
    filmStockId: stock,
    format: '135',
  });
  return roll;
}

const readRoll = async (page: Page, id: string) =>
  (await page.request.get(`/api/film-rolls/${id}`)).json();

const picker = (page: Page) => page.getByRole('combobox', { name: 'Camera' });

async function pickCamera(page: Page, name: string) {
  await picker(page).click();
  await page.getByRole('option', { name }).click();
}

async function openLoading(page: Page, roll: string) {
  await page.goto(`/film/rolls/${roll}`);
  await page.getByRole('button', { name: 'Load roll' }).click();
}

/** Saves a camera on the standard Add camera screen, opened from the picker. */
async function saveNewCamera(
  page: Page,
  model: string,
  { format = 'perBack', mount = /^Unknown mount/ } = {}
) {
  await page.getByLabel('Brand').fill('Nikon');
  await page.getByLabel('Model').fill(model);
  await page.getByRole('combobox', { name: 'Film format' }).click();
  await page
    .getByRole('option', {
      name: format === 'perBack' ? /back/i : /^120/,
    })
    .click();
  await page.getByRole('radio', { name: 'Interchangeable lens' }).click();
  await page.getByRole('combobox', { name: 'Mount' }).click();
  await page.getByRole('option', { name: mount }).click();
  await page.getByRole('button', { name: 'Add camera' }).click();
}

test('cancel keeps every entry; a saved camera is chosen and clears only its own fields', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const roll = await addRoll(page);
  await addCamera(page, { format: 'perBack' });
  await addLens(page, { brand: 'Canon', model: 'FD 50' });

  await openLoading(page, roll);
  await pickCamera(page, 'Nikon S2');
  const back = page.getByRole('checkbox', { name: /back accepts/i });
  await back.check();
  const others = page.getByLabel('Show lenses with other mounts');
  await others.check();
  const lens = page.getByLabel('Lens (optional)');
  await lens.click();
  await page.getByRole('option', { name: 'Canon FD 50' }).click();
  await page.getByLabel('Shooting ISO').fill('800');

  // Restoring is not a camera change: the lens and confirmations stay.
  async function expectEntries() {
    await expect(picker(page)).toContainText('Nikon S2');
    await expect(back).toBeChecked();
    await expect(others).toBeChecked();
    await expect(lens).toContainText('Canon FD 50');
    await expect(page.getByLabel('Shooting ISO')).toHaveValue('800');
  }
  await pickCamera(page, 'Add camera');
  await page.getByRole('link', { name: 'Cancel' }).click();
  await expectEntries();
  await pickCamera(page, 'Add camera');
  await expect(page).toHaveURL(/cameras\/new/);
  await page.goBack();
  await expectEntries();

  await pickCamera(page, 'Add camera');
  await saveNewCamera(page, 'F3', { mount: /^S / });
  await expect(picker(page)).toContainText('Nikon F3');
  await expect(back).not.toBeChecked();
  await expect(lens).not.toContainText('Canon FD 50');
  await expect(others).not.toBeChecked();
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('800');
  // Nothing is loaded until the photographer confirms.
  expect((await readRoll(page, roll)).loading).toBeNull();

  await back.check();
  await page.getByRole('button', { name: 'Save loading' }).click();
  await expect
    .poll(async () => (await readRoll(page, roll)).loading?.cameraTitle)
    .toBe('Nikon F3');
});

test('an incompatible new camera is explained, not chosen; loaded ones stay unavailable', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const earlier = await addRoll(page);
  const roll = await addRoll(page);
  const loaded = await addCamera(page);
  await write(page, `/api/film-rolls/${earlier}/actions`, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: loaded.id,
    lensId: null,
    loadedDate: null,
    shootingIso: null,
  });
  const history = (await readRoll(page, earlier)).loading;

  await openLoading(page, roll);
  await page.getByLabel('Shooting ISO').fill('200');
  await pickCamera(page, 'Add camera');
  await saveNewCamera(page, 'Kiev', { format: '120' });
  await expect(
    page.getByRole('alert').filter({ hasText: 'Kiev' })
  ).toBeVisible();
  await expect(picker(page)).not.toContainText('Kiev');
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('200');
  await picker(page).click();
  await expect(page.getByRole('option', { name: /Nikon S2/ })).toHaveAttribute(
    'aria-disabled',
    'true'
  );
  await page.keyboard.press('Escape');
  expect((await readRoll(page, roll)).loading).toBeNull();
  expect((await readRoll(page, earlier)).loading).toEqual(history);
});

test('a lost answer to the camera save is retried and still returns to the roll', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const roll = await addRoll(page);
  await openLoading(page, roll);
  await pickCamera(page, 'Add camera');
  await page.route('**/api/gear/cameras', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue()
  );
  await saveNewCamera(page, 'F3');
  await expect(page.getByRole('status')).toContainText(/confirm whether/i);
  // The save now goes through, but the list cannot be read on the way back.
  await page.unroute('**/api/gear/cameras');
  await page.route('**/api/gear/cameras', (route) =>
    route.request().method() === 'GET' ? route.abort() : route.continue()
  );
  await page.getByRole('button', { name: 'Add camera' }).click();
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect(retry).toBeVisible();
  await page.unroute('**/api/gear/cameras');
  await retry.click();
  await expect(picker(page)).toContainText('Nikon F3');
});

test('another account in the same tab neither gets nor replaces the draft', async ({
  page,
  registeredUser,
  otherRegisteredUser,
}) => {
  await signInTo(page, registeredUser);
  const roll = await addRoll(page);
  await openLoading(page, roll);
  await page.getByLabel('Shooting ISO').fill('800');
  await pickCamera(page, 'Add camera');

  await signOut(page, registeredUser.email);
  await expect(page).toHaveURL(/sign-in/);
  await signIn(page, otherRegisteredUser.email, otherRegisteredUser.password);
  await expect(page).not.toHaveURL(/sign-in/);
  await page.goto(`/film/rolls/${roll}?resumeRoll=1`);
  await expect(page.getByRole('link', { name: /back/i })).toBeVisible();
  await expect(page.getByLabel('Shooting ISO')).toHaveCount(0);
  const own = await addRoll(page);
  await openLoading(page, own);
  await page.getByLabel('Shooting ISO').fill('100');
  await pickCamera(page, 'Add camera');
  await page.getByRole('link', { name: 'Cancel' }).click();
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('100');

  await signOut(page, otherRegisteredUser.email);
  await expect(page).toHaveURL(/sign-in/);
  await signIn(page, registeredUser.email, registeredUser.password);
  await expect(page).not.toHaveURL(/sign-in/);
  await page.goto(`/film/rolls/${roll}?resumeRoll=1`);
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('800');
});

test('Add camera returns only to a roll in this app', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto(
    `/gear/cameras/new?returnToRoll=${encodeURIComponent('https://example.com/film/rolls/1')}`
  );
  await expect(page.getByRole('button', { name: 'Add camera' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cancel' })).toHaveCount(0);
});
