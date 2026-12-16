import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { cleanupCatalogLab } from './lab-actions';

test('LB6: only the photographer sees their star and private notes, never the admin catalog', async ({
  page,
  registeredUser,
  otherRegisteredUser,
}) => {
  // An administrator adds a public lab.
  setRole(otherRegisteredUser.email, 'admin');
  await signInTo(page, otherRegisteredUser);
  const name = `E2E catalog lab ${randomUUID()}`;
  try {
    const response = await page.request.post('/api/admin/labs', {
      headers: { Origin: new URL(page.url()).origin },
      data: { id: randomUUID(), name, city: 'Valencia' },
    });
    expect(response.status()).toBe(201);
    const { id } = (await response.json()) as { id: string };
    await page.context().clearCookies();

    // The photographer stars it from the list and writes private notes.
    await signInTo(page, registeredUser);
    await page.goto(`/film/labs?search=${encodeURIComponent(name)}`);
    const star = page.getByRole('button', { name: `Favorite, ${name}` });
    await star.click();
    await expect(page.getByText(`${name} added to favorites.`)).toBeVisible();
    await expect(star).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/film/labs?favorites=1&sort=favorites');
    await expect(
      page.getByRole('button', { name: 'Favorites only' })
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name })).toBeVisible();

    await page.goto(`/film/labs/${id}`);
    await expect(
      page.getByRole('heading', { name: 'Your notes, only you can see them' })
    ).toBeVisible();
    const notes = page.getByRole('textbox', { name: 'Notes' });
    await notes.focus();
    await notes.pressSequentially('Ask for Marta at the counter.');
    await page.getByRole('button', { name: 'Save notes' }).click();
    await expect(page.getByText('Your notes saved.')).toBeVisible();
    await page.reload();
    await expect(notes).toContainText('Ask for Marta at the counter.');
    await expect(
      page.getByRole('button', { name: `Favorite, ${name}` })
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Valencia')).toBeVisible();
    await page.context().clearCookies();

    // The administrator, another account, sees neither.
    await signInTo(page, otherRegisteredUser);
    await page.goto(`/film/labs/${id}`);
    await expect(
      page.getByRole('button', { name: `Favorite, ${name}` })
    ).toHaveAttribute('aria-pressed', 'false');
    await expect(
      page.getByRole('textbox', { name: 'Notes' })
    ).not.toContainText('Marta');

    // The admin catalog has no star, Favorites only, favorites-first sort or notes.
    await page.goto(`/admin/labs?search=${encodeURIComponent(name)}`);
    await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Favorite/ })).toHaveCount(
      0
    );
    await expect(
      page.getByRole('button', { name: 'Favorites only' })
    ).toHaveCount(0);
    await page.getByRole('button', { name: /^Sort: / }).click();
    await expect(
      page.getByRole('menuitemradio', { name: 'City' })
    ).toBeVisible();
    await expect(
      page.getByRole('menuitemradio', { name: 'Favorites first' })
    ).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.goto(`/admin/labs/${id}/edit`);
    await expect(page.getByLabel('Name')).toHaveValue(name);
    await expect(page.getByText(/Your notes/)).toHaveCount(0);
    await expect(page.getByText('Marta')).toHaveCount(0);
  } finally {
    cleanupCatalogLab(name);
  }
});

async function addPersonalLab(page: Page, name: string) {
  const response = await page.request.post('/api/labs', {
    headers: { Origin: new URL(page.url()).origin },
    data: { id: randomUUID(), name },
  });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

test('private notes: leaving asks first, and a lost answer is checked again', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const id = await addPersonalLab(page, 'Notes Lab');
  await page.goto(`/film/labs/${id}`);
  const notes = page.getByRole('textbox', { name: 'Notes' });
  await notes.focus();
  await notes.pressSequentially('Closed on Mondays.');

  await page.getByRole('link', { name: 'Back to labs' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Leave without saving?');
  await dialog.getByRole('button', { name: 'Stay' }).click();

  // The save lands, but its answer is lost, and so are reads until allowed.
  let canRead = false;
  await page.route(`**/api/labs/${id}**`, async (route) => {
    if (route.request().method() === 'PUT') {
      await route.fetch();
      return route.abort();
    }
    return canRead ? route.continue() : route.abort();
  });
  await page.getByRole('button', { name: 'Save notes' }).click();
  await expect(
    page.getByText(/Couldn't confirm whether your notes were saved/)
  ).toBeVisible();
  await page.getByRole('link', { name: 'Back to labs' }).click();
  await expect(dialog).toContainText('may still take effect');
  await dialog.getByRole('button', { name: 'Stay' }).click();

  canRead = true;
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Check again' })
    .click();
  await expect(page.getByText('Your notes saved.')).toBeVisible();
  await page.getByRole('link', { name: 'Back to labs' }).click();
  await expect(page).toHaveURL(/\/film\/labs$/);
});

test('under Favorites only, an unstarred lab stays until the list changes', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await addPersonalLab(page, 'Starred Lab');
  await page.goto('/film/labs?source=mine');
  const star = page.getByRole('button', { name: 'Favorite, Starred Lab' });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Favorites only' }).click();
  await expect(page).toHaveURL(/favorites=1/);
  await star.click();
  await expect(
    page.getByText('Starred Lab removed from favorites.')
  ).toBeVisible();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  // A second tap undoes it.
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('button', { name: /^Sort: / }).click();
  await page.getByRole('menuitemradio', { name: 'City' }).click();
  await expect(page.getByRole('link', { name: 'Starred Lab' })).toBeHidden();
});
