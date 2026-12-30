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

async function addRolls(page: Page, capacities: number[], name = 'Pan') {
  const stock = await write<FilmStock>(page, '/api/film-stocks', {
    id: randomUUID(),
    brand: 'Acme',
    name,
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
  const [first, second] = await addRolls(page, [24, 36]);
  const [third] = await addRolls(page, [36], 'Chrome');
  const [fourth] = await addRolls(page, [12], 'Ortho');
  const id = randomUUID();
  await write(page, '/api/lab-receipts', {
    id,
    total: { amount: '30', currency: 'EUR' },
    rollIds: [first!.id, second!.id, third!.id],
    lines: [
      { type: 'discount', amount: '2', rollIds: [first!.id] },
      { type: 'scanning', amount: '9', rollIds: [] },
    ],
  });

  await page.goto(`/film/receipts/${id}/edit`);
  await expect(chosen(page)).toHaveCount(3);
  await chooseRoll(page, fourth!);
  await expect(chosen(page)).toContainText([
    `Acme Pan · 135 · ${first!.shortId} · 24 exposures`,
    `Acme Pan · 135 · ${second!.shortId} · 36 exposures`,
    `Acme Chrome · 135 · ${third!.shortId} · 36 exposures`,
    `Acme Ortho · 135 · ${fourth!.shortId} · 12 exposures`,
  ]);
  await page
    .getByRole('button', { name: new RegExp(`Remove .*${first!.shortId}`) })
    .click();
  await expect(chosen(page)).toContainText([
    `${second!.shortId} · 36 exposures`,
    `${third!.shortId} · 36 exposures`,
    `${fourth!.shortId} · 12 exposures`,
  ]);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toMatchObject([
    {
      rollIds: [second!.id, third!.id, fourth!.id],
      lines: [
        { type: 'discount', amount: '2', rollIds: [] },
        { type: 'scanning', amount: '9', rollIds: [] },
      ],
    },
  ]);
});

test('LR10: a stale save offers conflict handling; delete from the header', async ({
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

const line = (page: Page, number: number) =>
  page.getByRole('group', { name: `Line ${number}` });

async function fillLine(
  page: Page,
  number: number,
  type: string,
  amount: string
) {
  await line(page, number).getByRole('combobox', { name: 'Type' }).click();
  await page.getByRole('option', { name: type }).click();
  await line(page, number)
    .getByLabel(/Amount/)
    .fill(amount);
}

test('LR3, LR4: save lines, then take a roll off the receipt and its line', async ({
  page,
}) => {
  const [first, second] = await addRolls(page, [24, 36]);
  await page.goto('/film/receipts/new');
  await page.getByLabel('Total').fill('30');
  await page.getByRole('combobox', { name: 'Currency' }).fill('EUR');
  await page.getByRole('option', { name: 'EUR' }).click();
  await chooseRoll(page, first!);
  await chooseRoll(page, second!);

  await page.getByRole('button', { name: 'Add line' }).click();
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(line(page, 1).getByRole('combobox')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await fillLine(page, 1, 'Development', '12');
  await page.getByRole('button', { name: 'Add line' }).click();
  await fillLine(page, 2, 'Discount', '2');
  await line(page, 2)
    .getByRole('checkbox', { name: new RegExp(first!.shortId) })
    .click();
  await line(page, 2)
    .getByRole('checkbox', { name: new RegExp(second!.shortId) })
    .click();
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  const [saved] = await receipts(page);
  expect(saved).toMatchObject({
    total: { amount: '30' },
    lines: [
      { type: 'development', amount: '12', rollIds: [] },
      { type: 'discount', amount: '2', rollIds: [first!.id, second!.id] },
    ],
  });

  await page.goto(`/film/receipts/${saved!.id}/edit`);
  await page
    .getByRole('button', { name: new RegExp(`Remove .*${first!.shortId}`) })
    .click();
  await page.getByRole('button', { name: 'Remove line 1' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toMatchObject([
    {
      rollIds: [second!.id],
      lines: [{ type: 'discount', amount: '2', rollIds: [second!.id] }],
    },
  ]);
});

test('LR7: a receipt keeps its archived lab, labelled, and saves', async ({
  page,
}) => {
  const labId = randomUUID();
  await write(page, '/api/labs', { id: labId, name: 'Old Lab' });
  const id = randomUUID();
  await write(page, '/api/lab-receipts', {
    id,
    total: { amount: '10', currency: 'EUR' },
    labId,
  });
  await write(
    page,
    `/api/labs/${labId}`,
    { name: 'Old Lab', status: 'archived', expectedVersion: 1 },
    'PUT'
  );

  await page.goto(`/film/receipts/${id}/edit`);
  await expect(page.getByRole('combobox', { name: 'Lab' })).toHaveValue(
    /Old Lab.*Archived/
  );
  await page.getByLabel('Order code').fill('A-1');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toMatchObject([{ labId, orderCode: 'A-1' }]);
});

test('LR14: a lost create response, retried, leaves one receipt', async ({
  page,
}) => {
  await page.goto('/film/receipts/new');
  await page.getByLabel('Total').fill('5');
  await page.getByRole('combobox', { name: 'Currency' }).fill('EUR');
  await page.getByRole('option', { name: 'EUR' }).click();
  // The create reaches the api, its answer and the check after it are lost.
  await page.route(
    '**/api/lab-receipts',
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      await route.fetch();
      await route.abort();
    },
    { times: 1 }
  );
  // Every try of that check, until the person retries.
  await page.route('**/api/lab-receipts/*', (route) => route.abort());
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(page.getByRole('status')).toContainText("Couldn't confirm", {
    timeout: 15_000,
  });
  await page.unroute('**/api/lab-receipts/*');
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(page).toHaveURL(/\/film\/receipts$/);
  expect(await receipts(page)).toHaveLength(1);
});

test('LR14: an add found to exist is not sent again, later changes stay', async ({
  page,
}) => {
  await page.goto('/film/receipts/new');
  await page.getByLabel('Total').fill('5');
  await page.getByRole('combobox', { name: 'Currency' }).fill('EUR');
  await page.getByRole('option', { name: 'EUR' }).click();
  await page.route(
    '**/api/lab-receipts',
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      await route.fetch();
      await route.abort();
    },
    { times: 1 }
  );
  await page.route('**/api/lab-receipts/*', (route) => route.abort());
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(page.getByRole('status')).toContainText("Couldn't confirm", {
    timeout: 15_000,
  });
  await page.unroute('**/api/lab-receipts/*');
  await page.getByLabel('Total').fill('6');
  await page.getByRole('button', { name: 'Add receipt' }).click();
  await expect(page).toHaveURL(/\/film\/receipts\/[\w-]+\/edit$/);
  await expect(page.getByLabel('Total')).toHaveValue('6');
  expect(await receipts(page)).toMatchObject([{ total: { amount: '5' } }]);
});
