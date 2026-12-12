import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addLens, signInTo } from './lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

test('a row opens the lens, which shows every recorded detail', async ({
  page,
}) => {
  await addLens(page, {
    nickname: 'Dad’s fifty',
    serialNumber: '0012345',
    apertures: [1.8, 2, 2.8, 4, 5.6, 8, 11, 16],
    condition: 'excellent',
    purchaseDate: '2024-09-20',
    purchasePrice: { amount: '120.50', currency: 'USD' },
    notes: '**Clean** glass',
  });
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: /Dad’s fifty/ }).click();

  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Dad’s fifty'
  );
  const navigation = page.getByRole('navigation', { name: 'breadcrumb' });
  await expect(navigation.getByText('Lens', { exact: true })).toBeVisible();
  await expect(page.getByText('Nikon Nikkor 50mm')).toBeVisible();
  await expect(page.getByText('50 mm')).toBeVisible();
  await expect(page.getByText('f/1.8').first()).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Aperture markings' }).getByRole('listitem')
  ).toHaveCount(8);
  await expect(page.getByText('0012345')).toBeVisible();
  await expect(page.getByText('Excellent')).toBeVisible();
  await expect(page.getByText('120.50 USD')).toBeVisible();
  await expect(page.getByText('Clean', { exact: true })).toHaveJSProperty(
    'tagName',
    'STRONG'
  );
});

test('Edit saves the changes and goes back to the lens', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: 'Nikon Nikkor 50mm' }).click();
  await page.getByRole('link', { name: 'Edit' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Edit Nikon Nikkor 50mm'
  );
  await expect(page.getByLabel('Focal length (mm)')).toHaveValue('50');
  await page.getByLabel('Your name for this lens (optional)').fill('Fifty');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
  await expect(page.getByText('Fifty was saved.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fifty');
});

test('Edit refuses a save based on an older version', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: 'Nikon Nikkor 50mm' }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByLabel('Model')).toHaveValue('Nikkor 50mm');

  // Another device stars the lens, which makes a new version.
  const id = new URL(page.url()).pathname.split('/')[3]!;
  const origin = new URL(page.url()).origin;
  const current = await (
    await page.request.get(`/api/gear/lenses/${id}`)
  ).json();
  const {
    canDelete: _canDelete,
    mountName: _mountName,
    id: _id,
    version,
    ...fields
  } = current;
  const res = await page.request.put(`/api/gear/lenses/${id}`, {
    data: { ...fields, favorite: true, expectedVersion: version },
    headers: { Origin: origin },
  });
  expect(res.ok()).toBe(true);

  await page.getByLabel('Model').fill('Nikkor 50mm AI-s');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page.getByText('This lens was changed on another device.')
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Save changes' })
  ).toBeDisabled();

  // Keeping my changes saves nothing by itself; the next Save does.
  await page.getByRole('button', { name: 'Keep my changes' }).click();
  await expect(page.getByLabel('Model')).toHaveValue('Nikkor 50mm AI-s');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
});

test('deleting from the lens goes back to the list', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: 'Nikon Nikkor 50mm' }).click();
  await page
    .getByRole('button', { name: 'More actions for Nikon Nikkor 50mm' })
    .click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect(page).toHaveURL('/gear/lenses');
  await expect(page.getByText('Nikon Nikkor 50mm was deleted.')).toBeVisible();
  await expect(page.getByText('No lenses yet')).toBeVisible();
});

test('an unknown lens says it was not found', async ({ page }) => {
  await page.goto('/gear/lenses/0b8f6c1e-7a52-4a5e-9d7e-3f1c2b4a5d6e');
  await expect(page.getByText('Lens not found')).toBeVisible();
  await page.getByRole('link', { name: 'Back to lenses' }).click();
  await expect(page).toHaveURL('/gear/lenses');
});

const TITLE = 'Nikon Nikkor 50mm';

async function openLens(page: Page) {
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: TITLE }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
}

async function openEdit(page: Page) {
  await openLens(page);
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByLabel('Model')).toHaveValue('Nikkor 50mm');
}

test('adding a lens opens its details', async ({ page }) => {
  await page.goto('/gear/lenses/new');
  await page.getByLabel('Brand').fill('Canon');
  await page.getByLabel('Model').fill('FD 35mm');
  await page.getByLabel('Focal length (mm)').fill('35');
  await page.getByLabel('Maximum aperture').fill('2');
  await page.getByRole('combobox', { name: 'Mount' }).click();
  await page.getByRole('option', { name: 'Unknown mount' }).click();
  await page.getByRole('button', { name: 'Add lens' }).click();

  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
  await expect(page.getByText('Canon FD 35mm was added')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Canon FD 35mm'
  );
  await expect(page.getByText('35 mm')).toBeVisible();
});

test('details not recorded say so', async ({ page }) => {
  await addLens(page);
  await openLens(page);
  // Nickname, markings, serial number, condition, date, price and notes.
  await expect(page.getByText('Not recorded')).toHaveCount(7);
  await expect(page.getByText('Previously owned')).toBeHidden();
});

test('the star on the lens adds it to favorites', async ({ page }) => {
  await addLens(page);
  await openLens(page);
  const star = page.getByRole('button', { name: `Favorite, ${TITLE}` });
  await expect(star).toHaveAttribute('aria-pressed', 'false');

  await star.click();
  await expect(page.getByText(`${TITLE} added to favorites.`)).toBeVisible();
  await page.reload();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
});

test('the lens can be marked as no longer owned and restored', async ({
  page,
}) => {
  await addLens(page);
  await openLens(page);
  const more = page.getByRole('button', { name: `More actions for ${TITLE}` });

  await more.click();
  await page.getByRole('menuitem', { name: 'Mark as no longer owned' }).click();
  await expect(
    page.getByText(`${TITLE} moved to Previously owned.`)
  ).toBeVisible();
  await expect(page.getByText('Previously owned', { exact: true })).toHaveCount(
    2 // the badge and the Ownership value
  );

  await more.click();
  await page.getByRole('menuitem', { name: 'Restore' }).click();
  await expect(page.getByText(`${TITLE} moved to Owned.`)).toBeVisible();
  await expect(
    page.getByText('Previously owned', { exact: true })
  ).toBeHidden();
});

test('the row menu opens the edit page', async ({ page }) => {
  await addLens(page);
  await page.goto('/gear/lenses');
  await page.getByRole('button', { name: `Actions for ${TITLE}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();

  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+\/edit$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    `Edit ${TITLE}`
  );
});

test('Cancel without changes goes back to the lens', async ({ page }) => {
  await addLens(page);
  await openEdit(page);
  await page.getByRole('link', { name: 'Cancel' }).click();

  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
});

test('Cancel with changes asks first, and Leave drops them', async ({
  page,
}) => {
  await addLens(page);
  await openEdit(page);
  await page.getByLabel('Model').fill('Nikkor 50mm AI-s');
  await page.getByRole('link', { name: 'Cancel' }).click();

  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Leave without saving?');
  await dialog.getByRole('button', { name: 'Stay' }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByLabel('Model')).toHaveValue('Nikkor 50mm AI-s');

  await page.getByRole('link', { name: 'Cancel' }).click();
  await dialog.getByRole('button', { name: 'Leave' }).click();
  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
});

test('Edit shows field errors and does not save', async ({ page }) => {
  await addLens(page);
  await openEdit(page);
  await page.getByLabel('Brand').fill('');
  await page.getByLabel('Focal length (mm)').fill('abc');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByText('Enter the brand.')).toBeVisible();
  await expect(
    page.getByText('Enter a focal length such as 50, or 35-70 for a zoom.')
  ).toBeVisible();
  await expect(page).toHaveURL(/\/edit$/);
});

test('Edit keeps the aperture markings and other details', async ({ page }) => {
  await addLens(page, {
    apertures: [1.8, 2.8, 4, 5.6, 8, 16],
    serialNumber: '0012345',
    notes: 'Clean glass',
  });
  await openEdit(page);
  await page.getByLabel('Your name for this lens (optional)').fill('Fifty');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fifty');
  await expect(
    page.getByRole('list', { name: 'Aperture markings' }).getByRole('listitem')
  ).toHaveText(['f/1.8', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/16']);
  await expect(page.getByText('0012345')).toBeVisible();
  await expect(page.getByText('Clean glass')).toBeVisible();
});

test('the breadcrumb on the edit page goes back to the lens', async ({
  page,
}) => {
  await addLens(page);
  await openEdit(page);
  await page
    .getByRole('navigation', { name: 'breadcrumb' })
    .getByRole('link', { name: 'Lens', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
});

test('a save whose response is lost is confirmed by reading the lens', async ({
  page,
}) => {
  await addLens(page);
  await openEdit(page);
  await page.route('**/api/gear/lenses/*', async (route) => {
    if (route.request().method() !== 'PUT') return route.continue();
    await route.fetch();
    await route.abort();
  });
  await page.getByLabel('Model').fill('Nikkor 50mm AI-s');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
});

test('browser Back asks before dropping changes', async ({ page }) => {
  await addLens(page);
  await openEdit(page);
  await page.getByLabel('Model').click();
  await page.getByLabel('Model').fill('Nikkor 50mm AI-s');
  // Not page.goBack(): it waits for a navigation, and the guard cancels it.
  const back = () => page.evaluate(() => window.history.back());
  await back();

  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Leave without saving?');
  await dialog.getByRole('button', { name: 'Stay' }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByLabel('Model')).toHaveValue('Nikkor 50mm AI-s');

  await page.getByLabel('Model').click();
  await back();
  await dialog.getByRole('button', { name: 'Leave' }).click();
  await expect(page).toHaveURL(/\/gear\/lenses\/[\w-]+$/);
});

test('saving an unchanged lens sends nothing, and a change of ownership says where it went', async ({
  page,
}) => {
  await addLens(page);
  await openEdit(page);
  await expect(page).toHaveTitle(`Edit ${TITLE} · Rollbound`);

  let writes = 0;
  page.on('request', (request) => {
    if (request.method() === 'PUT') writes += 1;
  });
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('No changes to save')).toBeVisible();
  expect(writes).toBe(0);

  await page.getByRole('switch', { name: 'I no longer own this' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page.getByText(`${TITLE} was saved. It is now in Previously owned.`)
  ).toBeVisible();
  await expect(page).toHaveTitle(`${TITLE} · Rollbound`);
});
