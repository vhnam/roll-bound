import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { CreateFilmRollsBody, FilmRoll } from '@roll-bound/contracts';

import { setRole, signIn, signOut } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';

async function post<Result>(page: Page, path: string, data: object) {
  // The proxy refuses writes whose Origin is not the web app.
  const res = await page.request.post(path, {
    data,
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(res.ok()).toBe(true);
  return (await res.json()) as Result;
}

async function addStock(page: Page) {
  const id = randomUUID();
  await post(page, '/api/film-stocks', { id, brand: 'Kodak', name: 'Gold' });
  return id;
}

async function addRolls(
  page: Page,
  filmStockId: string,
  status: CreateFilmRollsBody['status'],
  quantity = 1,
  extra: Partial<CreateFilmRollsBody> = {}
) {
  return post<FilmRoll[]>(page, '/api/film-rolls', {
    ids: Array.from({ length: quantity }, () => randomUUID()),
    filmStockId,
    format: '135',
    status,
    ...extra,
  });
}

/** The count link of a status: its name is the status and the number. */
const count = (page: Page, status: string, rolls: number) =>
  page.getByRole('main').getByRole('link', { name: `${status} ${rolls}` });

test('counts the rolls of each active status and opens its inventory tab', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const stock = await addStock(page);
  const camera = await addCamera(page);
  await addRolls(page, stock, 'inStock', 3);
  await addRolls(page, stock, 'loaded', 1, {
    loading: {
      cameraId: camera.id,
      loadedDate: null,
      unloadedDate: null,
      exposedFrames: null,
      shootingNotes: null,
    },
  });
  const [exposed] = await addRolls(page, stock, 'exposed', 2);
  await addRolls(page, stock, 'sentToLab');
  await addRolls(page, stock, 'developed');

  await page.goto('/');
  await expect(count(page, 'In stock', 3)).toBeVisible();
  await expect(count(page, 'Loaded', 1)).toBeVisible();
  await expect(count(page, 'Exposed', 2)).toBeVisible();
  await expect(count(page, 'Sent to lab', 1)).toBeVisible();

  await count(page, 'In stock', 3).click();
  await expect(page).toHaveURL('/film/rolls');
  await expect(
    page.getByRole('button', { name: /^Available/ })
  ).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await count(page, 'Sent to lab', 1).click();
  await expect(page).toHaveURL('/film/rolls?status=sentToLab');

  // A confirmed action refreshes the counts without reloading the page.
  await page.goto(`/film/rolls/${exposed!.id}`);
  await page.getByRole('button', { name: 'Discard roll' }).click();
  await page.getByLabel('Reason').fill('Fogged');
  await page.getByRole('button', { name: 'Save discard' }).click();
  await expect(
    page.getByRole('button', { name: 'Return to stock' })
  ).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(count(page, 'Exposed', 1)).toBeVisible();
  await expect(count(page, 'In stock', 3)).toBeVisible();
});

test('says there are no rolls, and recovers from a failed read', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await expect(page.getByText('No film rolls yet')).toBeVisible();
  const stock = await addStock(page);
  await addRolls(page, stock, 'inStock');

  await page.route('**/api/film-rolls', (route) =>
    route.fulfill({ status: 500, json: {} })
  );
  await page.goto('/');
  await expect(page.getByText("Couldn't load your film rolls.")).toBeVisible();
  await expect(page.getByText('No film rolls yet')).toHaveCount(0);

  await page.unroute('**/api/film-rolls');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(count(page, 'In stock', 1)).toBeVisible();
});

test("counts only the signed-in account's rolls, an administrator's too", async ({
  page,
  registeredUser,
  otherRegisteredUser,
}) => {
  await signInTo(page, registeredUser);
  await addRolls(page, await addStock(page), 'inStock', 2);
  await page.goto('/');
  await expect(count(page, 'In stock', 2)).toBeVisible();

  await signOut(page, registeredUser.email);
  await page.waitForURL(/\/auth\/sign-in/);
  setRole(otherRegisteredUser.email, 'admin');
  await signIn(page, otherRegisteredUser.email, otherRegisteredUser.password);
  await page.waitForURL((url) => !url.pathname.startsWith('/auth'));
  await page.goto('/');
  await expect(page.getByText('No film rolls yet')).toBeVisible();

  await addRolls(page, await addStock(page), 'exposed');
  await page.reload();
  await expect(count(page, 'Exposed', 1)).toBeVisible();
  await expect(count(page, 'In stock', 0)).toBeVisible();
});
