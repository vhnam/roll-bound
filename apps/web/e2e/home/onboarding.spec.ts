import type { Page } from '@playwright/test';

import type { FilmRoll } from '@roll-bound/contracts';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';
import { addRolls, addStock } from './home-actions';

const guidance = (page: Page) =>
  page.getByRole('region', { name: 'Get started' });

const step = (page: Page, title: string) =>
  guidance(page).getByRole('listitem').filter({ hasText: title });

/** The action of the Load roll step, by name. */
const loadStep = (page: Page, name: string) =>
  step(page, 'Load a roll').getByRole('button', { name });

/** The actions of the Home header, there with or without guidance. */
async function expectHeaderActions(page: Page) {
  const main = page.getByRole('main');
  for (const name of ['Add camera', 'Add rolls'])
    await expect(main.getByRole('button', { name }).first()).toBeVisible();
}

test('can be skipped for the visit, and past rolls recorded directly', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await expect(guidance(page)).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(guidance(page)).toHaveCount(0);
  await expectHeaderActions(page);

  await page
    .getByRole('main')
    .getByRole('button', { name: 'Add rolls' })
    .click();
  await expect(page).toHaveURL('/film/rolls/new');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByText('No film rolls yet')).toBeVisible();
  await expect(guidance(page)).toHaveCount(0);

  // A new visit offers it again.
  await page.reload();
  await expect(guidance(page)).toBeVisible();
});

test('follows saved work across reloads, and never loads a roll itself', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  // No camera, no roll: every step is open, and loading needs rolls first.
  await expect(
    step(page, 'Add a camera').getByRole('button', { name: 'Add camera' })
  ).toBeVisible();
  await expect(loadStep(page, 'Add rolls')).toBeVisible();

  const stock = await addStock(page);
  const [first] = await addRolls(page, stock, 'inStock');
  await page.reload();
  await expect(
    step(page, 'Add your film rolls').getByRole('button')
  ).toHaveCount(0);
  await expect(
    step(page, 'Add a camera').getByRole('button', { name: 'Add camera' })
  ).toBeVisible();

  // One available roll: straight to it, still not loaded.
  await loadStep(page, 'Load roll').click();
  await expect(page).toHaveURL(`/film/rolls/${first!.id}`);
  const saved = await page.request.get('/api/film-rolls');
  expect(((await saved.json()) as FilmRoll[])[0]!.loading).toBeNull();

  await addCamera(page);
  await addRolls(page, stock, 'inStock');
  await page.goto('/');
  await expect(step(page, 'Add a camera').getByRole('button')).toHaveCount(0);

  // Several: the Available list, to choose from.
  await loadStep(page, 'Load roll').click();
  await expect(page).toHaveURL('/film/rolls');
});

test('offers Add rolls with no available roll, and ends at any loading', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const stock = await addStock(page);
  const camera = await addCamera(page);
  await addRolls(page, stock, 'developed');
  await page.reload();
  await expect(loadStep(page, 'Add rolls')).toBeVisible();

  // A closed loading counts.
  await addRolls(page, stock, 'exposed', 1, {
    loading: {
      cameraId: camera.id,
      loadedDate: null,
      unloadedDate: null,
      exposedFrames: null,
      shootingNotes: null,
    },
  });
  await page.reload();
  await expect(
    page.getByRole('main').getByRole('link', { name: 'Exposed 1' })
  ).toBeVisible();
  await expect(guidance(page)).toHaveCount(0);
  await expectHeaderActions(page);
});

for (const [read, path, message] of [
  ['camera', '**/api/gear/cameras', "Couldn't load your cameras."],
  ['roll', '**/api/film-rolls', "Couldn't load your film rolls."],
] as const) {
  test(`asks for no setup when the ${read} read fails, until a retry succeeds`, async ({
    page,
    registeredUser,
  }) => {
    await signInTo(page, registeredUser);
    await addCamera(page);
    await page.route(path, (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    await expect(page.getByText(message)).toBeVisible();
    await expect(guidance(page)).toHaveCount(0);

    await page.unroute(path);
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(guidance(page)).toBeVisible();
    await expect(step(page, 'Add a camera').getByRole('button')).toHaveCount(0);
  });
}
