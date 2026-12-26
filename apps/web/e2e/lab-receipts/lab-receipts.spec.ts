import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { FilmRoll, FilmStock, LabReceipt } from '@roll-bound/contracts';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { read, write } from '../support/api';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

const receipts = (page: Page) => read<LabReceipt[]>(page, '/api/lab-receipts');

async function addRolls(page: Page, capacities: number[]) {
  const stock = await write<FilmStock>(page, '/api/film-stocks', {
    id: randomUUID(),
    brand: 'Acme',
    name: 'Pan',
  });
  const rolls: FilmRoll[] = [];
  for (const exposureCapacity of capacities) {
    const added = await write<FilmRoll[]>(page, '/api/film-rolls', {
      ids: [randomUUID()],
      filmStockId: stock.id,
      format: '135',
      exposureCapacity,
    });
    rolls.push(...added);
  }
  return rolls;
}

async function chooseRoll(page: Page, roll: FilmRoll) {
  await page.getByRole('combobox', { name: 'Rolls' }).fill(roll.shortId);
  await page.getByRole('option', { name: roll.shortId }).click();
}

const chosen = (page: Page) =>
  page.getByRole('list', { name: 'Chosen rolls' }).getByRole('listitem');

async function confirmDelete(page: Page) {
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
}

test('LR1: add a receipt with only a total, then delete it from the list', async ({
  page,
}) => {
  await page.goto('/film/receipts');
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await page.getByLabel('Total').fill('18.50');
  await page.getByRole('combobox', { name: 'Currency' }).fill('EUR');
  await page.getByRole('option', { name: 'EUR' }).click();
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toMatchObject([
    {
      total: { amount: '18.50', currency: 'EUR' },
      date: null,
      labId: null,
      orderCode: null,
      rollIds: [],
      lines: [],
    },
  ]);

  await page.getByRole('button', { name: /Actions for/ }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await confirmDelete(page);
  await expect(page.getByRole('table')).toBeHidden();
  expect(await receipts(page)).toEqual([]);
});

test('LR2: link rolls later; saved lines stay, without a removed roll', async ({
  page,
}) => {
  const [first, second, third] = await addRolls(page, [24, 36, 36]);
  const id = randomUUID();
  await write(page, '/api/lab-receipts', {
    id,
    total: { amount: '30', currency: 'EUR' },
    rollIds: [first!.id, second!.id],
    lines: [
      { type: 'discount', amount: '2', rollIds: [first!.id] },
      { type: 'scanning', amount: '9', rollIds: [] },
    ],
  });

  await page.goto(`/film/receipts/${id}/edit`);
  await expect(chosen(page)).toHaveCount(2);
  await chooseRoll(page, third!);
  await page
    .getByRole('button', { name: new RegExp(`Remove .*${first!.shortId}`) })
    .click();
  await expect(chosen(page)).toContainText([
    `${second!.shortId} · 36 exposures`,
    `${third!.shortId} · 36 exposures`,
  ]);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toMatchObject([
    {
      rollIds: [second!.id, third!.id],
      lines: [
        { type: 'discount', amount: '2', rollIds: [] },
        { type: 'scanning', amount: '9', rollIds: [] },
      ],
    },
  ]);
});

test('LR10: a stale save offers conflict handling; delete below the form', async ({
  page,
}) => {
  const id = randomUUID();
  const fields = { total: { amount: '10', currency: 'EUR' } };
  await write(page, '/api/lab-receipts', { id, ...fields });
  await page.goto(`/film/receipts/${id}/edit`);
  await page.getByLabel('Order code').fill('A-1');
  await write(
    page,
    `/api/lab-receipts/${id}`,
    {
      total: { amount: '12', currency: 'EUR' },
      date: null,
      labId: null,
      orderCode: null,
      rollIds: [],
      lines: [],
      expectedVersion: 1,
    },
    'PUT'
  );

  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Keep my changes' }).click();
  await expect(page.getByLabel('Total')).toHaveValue('12');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toMatchObject([
    { total: { amount: '12' }, orderCode: 'A-1' },
  ]);

  await page.goto(`/film/receipts/${id}/edit`);
  await page.getByRole('button', { name: 'Delete' }).click();
  await confirmDelete(page);
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toEqual([]);
});
