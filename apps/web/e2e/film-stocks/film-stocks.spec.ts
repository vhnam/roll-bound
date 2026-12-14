import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

async function addStock(
  page: Page,
  values: {
    brand: string;
    name: string;
    boxIso: string;
    filmType: string;
    format: string;
    process: string;
  }
) {
  await page.goto('/film/stocks');
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await page.getByLabel('Brand').fill(values.brand);
  await page.getByLabel('Name').fill(values.name);
  await page.getByLabel('Box ISO (optional)').fill(values.boxIso);
  await page.getByLabel('Film type (optional)').click();
  await page.getByRole('option', { name: values.filmType }).click();
  await page
    .getByRole('checkbox', { name: values.format, exact: true })
    .check();
  if (values.process !== 'C-41') {
    await page.getByRole('button', { name: 'Add process' }).click();
    await page.getByLabel('Process', { exact: true }).last().click();
    await page.getByRole('option', { name: values.process }).click();
  }
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
}

test('creates, views, edits and searches a personal film stock', async ({
  page,
}) => {
  await addStock(page, {
    brand: 'Lomography',
    name: 'LomoChrome Purple',
    boxIso: '100-400',
    filmType: 'Color negative',
    format: '120',
    process: 'C-41',
  });
  await page.getByLabel('Name').fill('LomoChrome Purple XR');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+$/);
  await expect(page.getByText('100-400', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('definition').filter({ hasText: 'Mine' })
  ).toBeVisible();

  await page.goto('/film/stocks');
  await page.getByLabel('Search film stocks').fill('LomoChrome');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/search=LomoChrome/);
  await expect(
    page.getByRole('link', { name: 'Lomography LomoChrome Purple XR' })
  ).toBeVisible();
});

test('source, search and combined stock filters survive browser navigation', async ({
  page,
}) => {
  await addStock(page, {
    brand: 'Lomography',
    name: 'LomoChrome Purple',
    boxIso: '100-400',
    filmType: 'Color negative',
    format: '120',
    process: 'C-41',
  });
  await addStock(page, {
    brand: 'Ilford',
    name: 'HP5 Plus',
    boxIso: '400',
    filmType: 'Black-and-white negative',
    format: '135 (35 mm)',
    process: 'Black-and-white',
  });

  await page.goto('/film/stocks');
  await page.getByRole('button', { name: /^Mine/ }).click();
  await expect(page.getByRole('table').getByRole('link')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'Type: All' }).click();
  await page.getByRole('option', { name: 'Type: Color negative' }).click();
  await expect(page).toHaveURL(/type=colorNegative/);
  await page.getByRole('combobox', { name: 'Format: All' }).click();
  await page.getByRole('option', { name: 'Format: Still: 120' }).click();
  await expect(page).toHaveURL(/format=still%3A120/);
  await page.getByRole('combobox', { name: 'ISO: All' }).click();
  await page.getByRole('option', { name: 'ISO: 100-400' }).click();
  await expect(page).toHaveURL(/iso=100-400/);
  await page.getByRole('combobox', { name: 'Process: All' }).click();
  await page.getByRole('option', { name: 'Process: C-41' }).click();
  await expect(page).toHaveURL(/process=C-41/);
  await page.getByLabel('Search film stocks').fill('Lomo');
  await page.getByRole('button', { name: 'Search', exact: true }).click();

  await expect(page).toHaveURL(/source=mine/);
  await expect(page).toHaveURL(/type=colorNegative/);
  await expect(page).toHaveURL(/format=still%3A120/);
  await expect(page).toHaveURL(/iso=100-400/);
  await expect(page).toHaveURL(/process=C-41/);
  await expect(page).toHaveURL(/search=Lomo/);
  await expect(page.getByRole('table').getByRole('link')).toHaveCount(1);
  await expect(
    page.getByRole('row', { name: /Lomography LomoChrome Purple/ })
  ).toBeVisible();
  await expect(page.getByRole('row', { name: /Ilford HP5 Plus/ })).toHaveCount(
    0
  );

  await page.goBack();
  await expect(page).not.toHaveURL(/search=Lomo/);
  await expect(
    page.getByRole('row', { name: /Lomography LomoChrome Purple/ })
  ).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/search=Lomo/);
  await page.reload();
  await expect(
    page.getByRole('row', { name: /Lomography LomoChrome Purple/ })
  ).toBeVisible();
});
