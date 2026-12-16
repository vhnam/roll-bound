import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { CreateLabBody } from '@roll-bound/contracts';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

async function addLabs(page: Page, labs: Omit<CreateLabBody, 'id'>[]) {
  for (const lab of labs) {
    const response = await page.request.post('/api/labs', {
      headers: { Origin: new URL(page.url()).origin },
      data: { id: randomUUID(), ...lab },
    });
    expect(response.status()).toBe(201);
  }
}

const rows = (page: Page) => page.getByRole('table').getByRole('link');

test('LB3: search and confirmed-service filters', async ({ page }) => {
  await addLabs(page, [
    {
      name: 'Riverside Film Lab',
      city: 'Valencia',
      country: 'ES',
      developmentProcesses: ['C-41', 'E-6'],
      scanning: 'yes',
    },
    {
      name: 'Old Quarter Darkroom',
      city: 'Valencia',
      developmentProcesses: ['E-6'],
      scanning: 'no',
    },
    // Development and scanning not recorded.
    { name: 'Mystery Lab', city: 'Valencia' },
    {
      name: 'Spree Lab',
      city: 'Berlin',
      developmentProcesses: ['E-6'],
      scanning: 'yes',
    },
  ]);

  // Mine only, so public labs from other tests stay out of the counts.
  await page.goto('/film/labs?source=mine');
  await page.getByLabel('Search labs').fill('valencia');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/search=valencia/);
  await expect(rows(page)).toHaveText([
    'Mystery Lab',
    'Old Quarter Darkroom',
    'Riverside Film Lab',
  ]);

  await page.getByRole('combobox', { name: 'Development: All' }).click();
  await page.getByRole('option', { name: 'Confirmed: E-6' }).click();
  await expect(rows(page)).toHaveText([
    'Old Quarter Darkroom',
    'Riverside Film Lab',
  ]);

  await page.getByRole('combobox', { name: 'Scanning: All' }).click();
  await page.getByRole('option', { name: 'Scanning: Yes' }).click();
  await expect(page).toHaveURL(/process=E-6/);
  await expect(page).toHaveURL(/scanning=yes/);
  await expect(rows(page)).toHaveText(['Riverside Film Lab']);

  // Not recorded is never counted as "no".
  await page.getByRole('combobox', { name: 'Confirmed: E-6' }).click();
  await page.getByRole('option', { name: 'Development: All' }).click();
  await page.getByRole('combobox', { name: 'Scanning: Yes' }).click();
  await page.getByRole('option', { name: 'Scanning: No' }).click();
  await expect(rows(page)).toHaveText(['Old Quarter Darkroom']);

  await page.reload();
  await expect(rows(page)).toHaveText(['Old Quarter Darkroom']);
});

test('LB11: a permanently closed lab stays listed with its label', async ({
  page,
}) => {
  const name = 'Old Town Lab';
  await page.goto('/film/labs');
  await page.getByRole('button', { name: 'Add lab' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('City or area (optional)').fill('Lisbon');
  await page.getByRole('button', { name: 'Add lab' }).click();
  await expect(page).toHaveURL(/\/film\/labs\/[\w-]+$/);
  await expect(
    page.getByRole('definition').filter({ hasText: 'Not recorded' }).first()
  ).toBeVisible();

  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Operating status').click();
  await page.getByRole('option', { name: 'Permanently closed' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/labs\/[\w-]+$/);
  await expect(page.getByText('Permanently closed').first()).toBeVisible();

  await page.goto('/film/labs?source=mine');
  const row = page.getByRole('row', { name: new RegExp(name) });
  await expect(row).toContainText('Permanently closed');

  // Archive saves at once and offers Undo.
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row).toContainText('Permanently closed');
});

test('LB12: scanner selection and default persist, and removing the default clears it', async ({
  page,
}) => {
  const scannerId = randomUUID();
  const response = await page.request.post('/api/scanners', {
    headers: { Origin: new URL(page.url()).origin },
    data: { id: scannerId, name: 'Lab test scanner' },
  });
  expect(response.status()).toBe(201);
  await page.goto('/film/labs/new');
  await page.getByLabel('Name', { exact: true }).fill('Scanner test lab');
  await page.getByLabel('Add scanner model').fill('Lab test scanner');
  await page.getByRole('option', { name: /Lab test scanner/ }).click();
  await page.getByLabel('Default scanner').click();
  await page.getByRole('option', { name: 'Lab test scanner' }).click();
  await page.getByRole('button', { name: 'Add lab', exact: true }).click();
  await expect(page).toHaveURL(/\/film\/labs\/[\w-]+$/);
  const labId = page.url().split('/').pop();
  let lab = await (await page.request.get(`/api/labs/${labId}`)).json();
  expect(lab.scannerIds).toEqual([scannerId]);
  expect(lab.defaultScannerId).toBe(scannerId);
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(new RegExp(`/film/labs/${labId}$`));
  lab = await (await page.request.get(`/api/labs/${labId}`)).json();
  expect(lab.scannerIds).toEqual([]);
  expect(lab.defaultScannerId).toBeNull();
});
