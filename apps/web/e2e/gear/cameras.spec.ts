import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera, CANONET } from './camera-actions';
import { signInTo } from './lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

/** Chooses `option` in the select labeled `label`. */
async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByLabel(label, { exact: true }).click();
  await page.getByRole('option', { name: option }).click();
}

test('adds a camera with a built-in lens, its markings and its shutter speeds', async ({
  page,
}) => {
  await page.goto('/gear/cameras');
  // With no cameras, the empty state holds the only add button.
  await page.getByRole('button', { name: 'Add camera' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Add camera'
  );

  await page.getByLabel('Brand').fill('Canon');
  await page.getByLabel('Model').fill('Canonet QL17');
  // 35mm is chosen at first.
  await expect(page.getByLabel('Film format', { exact: true })).toHaveText(
    /35mm/
  );
  await page.getByLabel('Built-in lens', { exact: true }).check();

  // Leaving the name fills the focal length and maximum aperture (AC8).
  await page.getByLabel('Built-in lens name').fill('Canon Lens 40mm f/1.7');
  await page.getByLabel('Lens serial number (optional)').click();
  await expect(page.getByLabel('Focal length (mm)')).toHaveValue('40');
  await expect(page.getByLabel('Maximum aperture')).toHaveValue('1.7');
  await expect(page.getByText('Filled from the name')).toHaveCount(2);
  await page.getByLabel('Lens serial number (optional)').fill('987654');

  await page.getByRole('button', { name: /Aperture markings/ }).click();
  await choose(page, 'Smallest aperture', 'f/16');
  await expect(
    page.getByRole('list', { name: 'Recorded markings' }).getByRole('button')
  ).toHaveCount(8);

  await page.getByLabel('Camera serial number (optional)').fill('089241');
  await page.getByRole('button', { name: /Shutter speeds/ }).click();
  await choose(page, 'Slowest speed', '1s');
  await choose(page, 'Fastest speed', '1/1000');
  await expect(
    page.getByRole('list', { name: 'Recorded speeds' }).getByRole('button')
  ).toHaveCount(11);
  await page.getByLabel('Add a speed').fill('b');
  await page.getByLabel('Add a speed').press('Enter');
  await expect(page.getByLabel('Include Bulb (B)')).toBeChecked();
  await expect(
    page.getByRole('button', { name: /Shutter speeds/ })
  ).toContainText('1s to 1/1000, 11 speeds, B');

  await page.getByRole('button', { name: 'Add camera' }).click();
  await expect(page).toHaveURL(/\/gear\/cameras\/[\w-]+$/);
  await expect(
    page.getByText('Canon Canonet QL17 was added to your cameras.')
  ).toBeVisible();
  await expect(page.getByText('40 mm')).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Shutter speeds' }).getByRole('listitem')
  ).toHaveCount(12);

  await page.goto('/gear/cameras');
  const row = page.getByRole('row', { name: /Canon Canonet QL17/ });
  await expect(row).toContainText('Built-in 40 mm f/1.7');
  await expect(row).toContainText('Camera 089241');
  await expect(row).toContainText('Lens 987654');
});

test('the mount list follows the film format, and a mount that no longer fits blocks the save', async ({
  page,
}) => {
  await page.goto('/gear/cameras/new');
  await page.getByLabel('Brand').fill('Hasselblad');
  await page.getByLabel('Model').fill('500C/M');
  await page.getByLabel('Interchangeable lens').check();

  await choose(page, 'Film format', '120');
  await page.getByLabel('Mount').click();
  await expect(page.getByRole('option', { name: /^S / })).toHaveCount(0);
  await page.getByRole('option', { name: /Hasselblad V/ }).click();

  await choose(page, 'Film format', '35mm');
  await expect(
    page.getByText('Hasselblad V is not used with 35mm. Choose another mount.')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Add camera' }).click();
  await expect(
    page.getByText('Not saved. Check the marked fields.')
  ).toBeVisible();

  await choose(page, 'Film format', '120');
  await page.getByRole('button', { name: 'Add camera' }).click();
  await expect(page).toHaveURL(/\/gear\/cameras\/[\w-]+$/);
  await expect(page.getByText('Hasselblad V mount')).toBeVisible();
});

test('changing a saved camera to a built-in lens warns, then saves without the mount', async ({
  page,
}) => {
  await addCamera(page);
  await page.goto('/gear/cameras');
  await page.getByRole('link', { name: 'Nikon S2' }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Edit Nikon S2'
  );

  await page.getByLabel('Built-in lens', { exact: true }).check();
  await expect(page.getByText('Saving will remove the S mount.')).toBeVisible();
  await page.getByLabel('Interchangeable lens').check();
  await expect(page.getByText('Saving will remove the S mount.')).toHaveCount(
    0
  );
  await page.getByLabel('Built-in lens', { exact: true }).check();

  await page.getByLabel('Built-in lens name').fill('Nikkor 50mm f/1.4');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/gear\/cameras\/[\w-]+$/);
  await expect(page.getByText('Nikon S2 was saved.')).toBeVisible();
  await expect(page.getByText('Nikkor 50mm f/1.4')).toBeVisible();
  await expect(page.getByText('f/1.4', { exact: true })).toBeVisible();
});

test('search finds a camera by its lens serial number, and the format filter narrows the list', async ({
  page,
}) => {
  await addCamera(page, { ...CANONET });
  await addCamera(page, {
    brand: 'Hasselblad',
    model: '500C/M',
    format: '120',
    mountId: null,
  });
  await addCamera(page);
  await page.goto('/gear/cameras');
  await expect(page.getByText('3 cameras', { exact: true })).toBeVisible();

  await page.getByLabel('Search cameras').fill('987654');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText('1 of 3 cameras for “987654”')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Canon Canonet QL17' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await page.getByRole('button', { name: /Format: All/ }).click();
  await page.getByRole('menuitemradio', { name: '120' }).click();
  await expect(page.getByText('1 of 3 cameras')).toBeVisible();
  await expect(
    page.getByRole('row', { name: /Hasselblad 500C\/M/ })
  ).toContainText('Other mount');
});

test('deleting from the camera goes back to the list', async ({ page }) => {
  await addCamera(page);
  await page.goto('/gear/cameras');
  await page.getByRole('link', { name: 'Nikon S2' }).click();
  await page.getByRole('button', { name: 'More actions for Nikon S2' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(
    page.getByText('This permanently deletes the camera and its details.')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();

  await expect(page).toHaveURL(/\/gear\/cameras$/);
  await expect(page.getByText('Nikon S2 was deleted.')).toBeVisible();
  await expect(page.getByText('No cameras yet')).toBeVisible();
});

test('the ownership filter starts at All, with an Ownership column, and Owned narrows it', async ({
  page,
}) => {
  await addCamera(page, { ...CANONET, ownership: 'previouslyOwned' });
  await addCamera(page);
  await page.goto('/gear/cameras');
  await expect(page.getByText('2 cameras', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('columnheader', { name: 'Ownership' })
  ).toBeVisible();
  await expect(
    page.getByRole('row', { name: /Canon Canonet QL17/ })
  ).toContainText('Previously owned');
  await expect(page.getByRole('row', { name: /Nikon S2/ })).toContainText(
    'Owned'
  );

  await page.getByRole('button', { name: /Ownership: All/ }).click();
  await page
    .getByRole('menuitemradio', { name: 'Owned (1)', exact: true })
    .click();
  await expect(page.getByText('1 owned camera')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Canon Canonet QL17' })
  ).toBeHidden();
  await expect(
    page.getByRole('columnheader', { name: 'Ownership' })
  ).toBeHidden();
});

test('the ownership filter is in the URL, so Back, the breadcrumb and a reload keep it', async ({
  page,
}) => {
  await addCamera(page, { ...CANONET, ownership: 'previouslyOwned' });
  await addCamera(page);
  await page.goto('/gear/cameras');
  await page.getByRole('button', { name: /Ownership: All/ }).click();
  await page.getByRole('menuitemradio', { name: /Previously owned/ }).click();
  // A radio choice leaves the menu open.
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Canon Canonet QL17' }).click();
  await expect(page).toHaveURL(/\/gear\/cameras\/[^/]+$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/gear\/cameras\?ownership=previouslyOwned$/);
  await expect(page.getByText('1 previously owned camera')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Canon Canonet QL17' })
  ).toBeVisible();

  // The breadcrumb back to the list keeps it too.
  await page.getByRole('link', { name: 'Canon Canonet QL17' }).click();
  await page
    .getByRole('navigation', { name: 'breadcrumb' })
    .getByRole('link', { name: 'Cameras' })
    .click();
  await expect(page).toHaveURL(/\/gear\/cameras\?ownership=previouslyOwned$/);
  await expect(page.getByText('1 previously owned camera')).toBeVisible();

  // The query string keeps it through a reload too, and Clear removes it.
  await page.reload();
  await expect(page.getByText('1 previously owned camera')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(page).toHaveURL(/\/gear\/cameras$/);
  await expect(page.getByText('2 cameras', { exact: true })).toBeVisible();
});
