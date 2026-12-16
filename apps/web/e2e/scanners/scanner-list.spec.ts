import { randomUUID } from 'node:crypto';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test('SC3 and SC17: search descriptions and archive, restore, and undo', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  for (const scanner of [
    { name: 'Alpha scanner', description: 'Medium format  negatives' },
    { name: 'Beta scanner', description: 'Slide film' },
  ]) {
    const response = await page.request.post('/api/scanners', {
      headers: { Origin: new URL(page.url()).origin },
      data: { id: randomUUID(), ...scanner },
    });
    expect(response.status()).toBe(201);
  }
  await page.goto('/film/scanners?source=mine');
  await page.getByLabel('Search scanners').fill('  MEDIUM   FORMAT ');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('row', { name: /Alpha scanner/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Beta scanner/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('row', { name: /Alpha scanner/ })).toBeVisible();
  await page.getByRole('button', { name: 'Actions for Alpha scanner' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await expect(page.getByRole('row', { name: /Alpha scanner/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('row', { name: /Alpha scanner/ })).toBeVisible();
  await page.getByRole('button', { name: 'Actions for Alpha scanner' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await page.getByRole('button', { name: /Archived/ }).click();
  await page.getByRole('button', { name: 'Restore Alpha scanner' }).click();
  await expect(page.getByRole('row', { name: /Alpha scanner/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('row', { name: /Alpha scanner/ })).toBeVisible();
});
