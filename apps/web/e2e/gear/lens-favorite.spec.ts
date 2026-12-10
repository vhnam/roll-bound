import type { Page, Route } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addLens, signInTo } from './lens-actions';

const TITLE = 'Nikon Nikkor 50mm';
const ADDED = `${TITLE} added to favorites.`;
const REMOVED = `${TITLE} removed from favorites.`;

const star = (page: Page) =>
  page.getByRole('button', { name: `Favorite, ${TITLE}` });
const actions = (page: Page) =>
  page.getByRole('button', { name: `Actions for ${TITLE}` });

// Holds every lens write until `release` is called; reads go through.
async function holdWrites(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/gear/lenses/*', async (route: Route) => {
    if (route.request().method() !== 'GET') await released;
    await route.continue();
  });
  return release;
}

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
  await addLens(page);
  await page.goto('/gear/lenses');
});

test('starring a lens shows it at once and confirms with a message', async ({
  page,
}) => {
  await expect(star(page)).toHaveAttribute('aria-pressed', 'false');

  const release = await holdWrites(page);
  await star(page).focus();
  await page.keyboard.press('Space');
  // Before the save answers: the star is on and keeps focus, and no message yet.
  await expect(star(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(star(page)).toBeFocused();
  await expect(page.getByText(ADDED)).toBeHidden();

  release();
  await expect(page.getByText(ADDED)).toBeVisible();
  await expect(star(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(star(page)).toBeFocused();

  await page.reload();
  await expect(star(page)).toHaveAttribute('aria-pressed', 'true');
});

test('removing the star replaces the message, which then closes on its own', async ({
  page,
}) => {
  await star(page).click();
  await expect(page.getByText(ADDED)).toBeVisible();

  await star(page).click();
  await expect(page.getByText(REMOVED)).toBeVisible();
  await expect(page.getByText(ADDED)).toBeHidden();
  await expect(star(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText(REMOVED)).toBeHidden({ timeout: 15_000 });
});

test('a failed save puts the star back and explains', async ({ page }) => {
  await page.route('**/api/gear/lenses/*', (route) =>
    route.request().method() === 'GET'
      ? route.continue()
      : route.fulfill({ status: 500, body: '{}' })
  );
  await star(page).focus();
  await page.keyboard.press('Space');

  await expect(page.getByText(new RegExp(`Couldn't .*${TITLE}`))).toBeVisible();
  await expect(page.getByText(ADDED)).toBeHidden();
  await expect(star(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(star(page)).toBeFocused();
});

test('while a lens saves, its menu opens but only Edit can be chosen', async ({
  page,
}) => {
  const release = await holdWrites(page);
  await star(page).click();

  await actions(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeEnabled();
  for (const name of ['Mark as no longer owned', 'Delete']) {
    await expect(page.getByRole('menuitem', { name })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  }
  await page.keyboard.press('Escape');
  await expect(actions(page)).toBeFocused();

  release();
  await expect(page.getByText(ADDED)).toBeVisible();
  await expect(actions(page)).toBeFocused();
});

test('Favorites only lists starred lenses', async ({ page }) => {
  await addLens(page, { brand: 'Leica', model: 'Summicron 35mm' });
  await page.reload();
  await star(page).click();
  await expect(page.getByText(ADDED)).toBeVisible();

  await page.getByRole('button', { name: 'Favorites only' }).click();
  await expect(page.getByRole('link', { name: TITLE })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Leica Summicron 35mm' })
  ).toBeHidden();
});
