import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from './lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

test('the mount picker narrows as you type, and a chosen mount fills the field', async ({
  page,
}) => {
  await page.goto('/gear/lenses/new');
  const mount = page.getByRole('combobox', { name: 'Mount' });

  // A name that starts with the text comes first.
  await mount.fill('nikon');
  const options = page.getByRole('option');
  await expect(options.first()).toContainText('Nikon F');
  const matches = await options.count();
  expect(matches).toBeLessThan(10);

  await mount.fill('zzz');
  // Unknown mount stays offered, whatever was typed.
  await expect(
    page.getByRole('option', { name: 'Unknown mount' })
  ).toBeVisible();

  await mount.fill('nikon f');
  await page.getByRole('option', { name: /^Nikon F/ }).click();
  await expect(mount).toHaveValue('Nikon F');

  // Opening it again lists every mount, not only the chosen one.
  await page.getByRole('combobox', { name: 'Mount' }).click();
  await expect(page.getByRole('option').nth(5)).toBeVisible();
});

test('Unknown mount is found by typing, and saves a lens with no mount', async ({
  page,
}) => {
  await page.goto('/gear/lenses/new');
  await page.getByLabel('Brand').fill('Canon');
  await page.getByLabel('Model').fill('FD 50mm');
  await page.getByLabel('Focal length (mm)').fill('50');
  await page.getByLabel('Maximum aperture').fill('1.8');
  await page.getByRole('combobox', { name: 'Mount' }).fill('unknown');
  await page.getByRole('option', { name: /Unknown mount/ }).click();
  await expect(page.getByRole('listbox')).toBeHidden();
  await page.getByRole('button', { name: 'Add lens' }).click();

  // Not /gear/lenses/new: the lens was saved and its details are open.
  await expect(page).toHaveURL(/\/gear\/lenses\/(?!new$)[\w-]+$/);
  await expect(page.getByText('Unknown mount')).toBeVisible();
});

test('the camera form searches the same mounts', async ({ page }) => {
  await page.goto('/gear/cameras/new');
  await page.getByLabel('Interchangeable lens').check();
  await page.getByRole('combobox', { name: 'Mount' }).fill('hasselblad');
  await expect(page.getByRole('option')).toHaveCount(2);
  await expect(page.getByRole('option').first()).toContainText('Hasselblad V');
});
