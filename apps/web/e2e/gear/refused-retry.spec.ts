import type { Page, Route } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addLens, signInTo } from './lens-actions';

const TITLE = 'Nikon Nikkor 50mm';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

/** The first write gets no answer; from the retry on, the session has ended. */
async function loseThenRefuse(page: Page) {
  let writes = 0;
  await page.route('**/api/gear/lenses**', async (route: Route) => {
    const isRead = route.request().method() === 'GET';
    if (!isRead) writes += 1;
    if (!isRead && writes === 1) return route.abort();
    if (writes < 2) return route.continue();
    await route.fulfill({
      status: 401,
      json: { code: 'UNAUTHENTICATED', message: 'Unauthorized' },
    });
  });
}

/** Presses `button` and waits for the read that follows a refused retry. */
async function retryAndAwaitRead(page: Page, button: string) {
  const read = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      /\/api\/gear\/lenses\/[\w-]+$/.test(response.url())
  );
  await page.getByRole('button', { name: button }).click();
  await read;
}

async function expectUnconfirmed(page: Page, message: RegExp) {
  // The replaced toast can still be closing.
  await expect(page.getByText(message).first()).toBeVisible();
  await expect(page.getByText(/Your session ended/).first()).toBeVisible();
  await expect(
    page.getByText(/Not saved|Couldn't (delete|change)/)
  ).toHaveCount(0);
}

test('a refused retry of an edit stays unconfirmed', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: TITLE }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await loseThenRefuse(page);
  await page.getByLabel('Model').fill('Changed');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(/Couldn't confirm/)).toBeVisible();

  await retryAndAwaitRead(page, 'Save changes');
  await expectUnconfirmed(page, /Couldn't confirm whether .* was saved/);
});

test('a refused retry of an add stays unconfirmed', async ({ page }) => {
  await page.goto('/gear/lenses/new');
  await loseThenRefuse(page);
  await page.getByLabel('Brand').fill('Nikon');
  await page.getByLabel('Model').fill('Nikkor 50mm');
  await page.getByLabel('Focal length (mm)').fill('50');
  await page.getByLabel('Maximum aperture').fill('1.8');
  await page.getByLabel('Mount', { exact: true }).click();
  await page.getByRole('option', { name: 'Unknown mount' }).click();
  await page.getByRole('button', { name: 'Add lens' }).click();
  await expect(page.getByText(/Couldn't confirm/)).toBeVisible();

  await retryAndAwaitRead(page, 'Add lens');
  await expectUnconfirmed(page, /Couldn't confirm whether .* was saved/);
});

test('a refused retry of a deletion stays unconfirmed', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await loseThenRefuse(page);
  const openDelete = async () => {
    await page.getByRole('button', { name: `Actions for ${TITLE}` }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
  };
  await openDelete();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(/Couldn't confirm/)).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  await openDelete();
  await retryAndAwaitRead(page, 'Delete');
  await expectUnconfirmed(page, /Couldn't confirm whether .* was deleted/);
});

test('a refused retry of a row action stays unconfirmed', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await loseThenRefuse(page);
  const star = `Favorite, ${TITLE}`;
  await page.getByRole('button', { name: star }).click();
  await expect(page.getByText(/Couldn't confirm the change/)).toBeVisible();

  await retryAndAwaitRead(page, star);
  await expectUnconfirmed(page, /Couldn't confirm the change/);
});

test('signing in from a new tab keeps the draft', async ({
  page,
  context,
  registeredUser,
}) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: TITLE }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Model').fill('Changed');
  await context.clearCookies();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(/Not saved. Your session ended/)).toBeVisible();

  const newTab = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Sign in' }).click();
  const signInPage = await newTab;
  await signInTo(signInPage, registeredUser);
  await signInPage.close();

  // Coming back to the tab checks the session again.
  const check = page.waitForResponse('**/api/auth/get-session**');
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange'))
  );
  await check;
  await expect(page.getByLabel('Model')).toHaveValue('Changed');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Nikon Changed was saved.')).toBeVisible();
});

test('Keep my changes offers sign in when the session ended', async ({
  page,
  context,
}) => {
  const lens = await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: TITLE }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Model').fill('Mine');
  // Another device saves first.
  const { id, ...fields } = lens;
  const other = await page.request.put(`/api/gear/lenses/${id}`, {
    data: {
      ...fields,
      model: 'Theirs',
      serialNumber: null,
      ownership: 'owned',
      favorite: false,
      purchaseDate: null,
      purchasePrice: null,
      condition: null,
      notes: null,
      apertures: [],
      expectedVersion: 1,
    },
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(other.ok()).toBe(true);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(/changed on another device/)).toBeVisible();

  await context.clearCookies();
  await page.getByRole('button', { name: 'Keep my changes' }).click();
  await expect(
    page.getByText(/Couldn't load the latest version. Your session ended/)
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('a row check of a deletion offers sign in when the session ended', async ({
  page,
  context,
}) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.route('**/api/gear/lenses/*', (route) =>
    route.request().method() === 'DELETE' ? route.abort() : route.continue()
  );
  await page.getByRole('button', { name: `Actions for ${TITLE}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(/Couldn't confirm whether/)).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  // The closing dialog has its own Check again.
  await expect(page.getByRole('alertdialog')).toBeHidden();

  await context.clearCookies();
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByText(/Your session ended/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
