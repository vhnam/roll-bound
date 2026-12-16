import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test('adds and edits a scanner, and archives and restores it from edit', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/scanners/new');
  await page.getByLabel('Name', { exact: true }).fill('Workflow scanner');
  await page.getByRole('button', { name: 'Add scanner' }).click();
  await expect(page).toHaveURL(/\/film\/scanners$/);
  await page
    .getByRole('button', { name: 'Actions for Workflow scanner' })
    .click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Updated scanner');
  await expect(page.getByRole('button', { name: 'Archive' })).toBeDisabled();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/scanners$/);
  await page
    .getByRole('button', { name: 'Actions for Updated scanner' })
    .click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Restore' })).toBeEnabled();
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByRole('button', { name: 'Archive' })).toBeEnabled();
});
