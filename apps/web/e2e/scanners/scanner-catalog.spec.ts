import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test('admin manages a public scanner and photographers see its availability', async ({
  page,
  browser,
  baseURL,
  registeredUser,
  otherRegisteredUser,
}) => {
  const name = `E2E catalog scanner ${randomUUID()}`;
  const photographer = await browser.newContext({ baseURL });
  try {
    setRole(registeredUser.email, 'admin');
    await signInTo(page, registeredUser);
    await page.goto('/admin/scanners/new');
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Add catalog scanner' }).click();
    await expect(page).toHaveURL(/\/admin\/scanners$/);
    const otherPage = await photographer.newPage();
    await signInTo(otherPage, otherRegisteredUser);
    await otherPage.goto(`/film/scanners?search=${encodeURIComponent(name)}`);
    await expect(
      otherPage.getByRole('row', { name: new RegExp(name) })
    ).toBeVisible();
    await page.goto(`/admin/scanners?search=${encodeURIComponent(name)}`);
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await page.getByLabel('Description (optional)').fill('Catalog description');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await page.goto(`/admin/scanners?search=${encodeURIComponent(name)}`);
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(page.getByRole('alertdialog')).toContainText(
      '0 labs and 0 scans'
    );
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Cancel' })
      .click();
    await expect(
      page.getByRole('row', { name: new RegExp(name) })
    ).toBeVisible();
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Archive' })
      .click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(
      page.getByRole('row', { name: new RegExp(name) })
    ).toBeVisible();
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Archive' })
      .click();
    await otherPage.reload();
    await expect(
      otherPage.getByRole('row', { name: new RegExp(name) })
    ).toHaveCount(0);
    await page.getByRole('button', { name: /^Archived/ }).click();
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Restore' }).click();
    await otherPage.reload();
    await expect(
      otherPage.getByRole('row', { name: new RegExp(name) })
    ).toBeVisible();
  } finally {
    await photographer.close();
    execFileSync(
      'pnpm',
      [
        '--filter',
        '@roll-bound/api',
        'exec',
        'node',
        'scripts/with-e2e-db.ts',
        'node',
        'test/support/cleanup-catalog-scanner.ts',
        name,
      ],
      { stdio: 'pipe' }
    );
  }
});
