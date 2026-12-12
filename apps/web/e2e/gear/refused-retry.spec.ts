import type { Page, Route } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addLens, signInTo } from './lens-actions';

const TITLE = 'Nikon Nikkor 50mm';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

/** The first write gets no answer; a retry is refused, as after a session ends. */
async function loseThenRefuse(page: Page) {
  let isFirst = true;
  await page.route('**/api/gear/lenses**', async (route: Route) => {
    if (route.request().method() === 'GET') return route.continue();
    if (isFirst) {
      isFirst = false;
      return route.abort();
    }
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
