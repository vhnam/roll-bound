import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { signIn, signOut } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { write } from '../support/api';

async function addStock(page: Page) {
  const id = randomUUID();
  const name = `HP5 ${id.slice(0, 8)}`;
  await write(page, '/api/film-stocks', {
    id,
    brand: 'Ilford',
    name,
    formats: ['135', '120'],
  });
  return name;
}

const rolls = async (page: Page) =>
  (await page.request.get('/api/film-rolls')).json();

async function choose(page: Page, field: string, option: string | RegExp) {
  await page.getByRole('combobox', { name: field, exact: true }).click();
  await page.getByRole('option', { name: option }).click();
}

// Wait before the next step: the form being left has its own Cancel, and its
// path can be an add screen's too (a new lab).
const expectAddScreen = (page: Page) => expect(page).toHaveURL(/returnToRoll=/);

const picker = (page: Page) =>
  page.getByRole('combobox', { name: 'Camera', exact: true });

async function saveNewCamera(page: Page, model: string, format: RegExp) {
  await page.getByLabel('Brand').fill('Nikon');
  await page.getByLabel('Model').fill(model);
  await choose(page, 'Film format', format);
  await page.getByRole('radio', { name: 'Interchangeable lens' }).click();
  await choose(page, 'Mount', /^Unknown mount/);
  await page.getByRole('button', { name: 'Add camera' }).click();
}

test('a new roll keeps its draft while a stock and a camera are added', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/rolls/new');
  await choose(page, 'Status', 'Loaded');
  await page.getByLabel('Where you got it').fill('Gift');

  // A personal stock first, in the same journey.
  await page.getByLabel('Film stock').click();
  await page.getByText('Add new film stock').click();
  await page.getByLabel('Brand').fill('Kodak');
  await page.getByLabel('Name').fill('Vision');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/rolls\/new\?resumeRoll=1/);
  await expect(page.getByLabel('Film stock')).toHaveValue(/Kodak Vision/);

  await page.getByLabel('Shooting ISO').fill('800');
  const loadedDate = await page.locator('#loadedDate').textContent();
  async function expectDraft() {
    await expect(page.getByLabel('Film stock')).toHaveValue(/Kodak Vision/);
    await expect(
      page.getByRole('combobox', { name: 'Format', exact: true })
    ).toContainText('135');
    await expect(page.getByLabel('Shooting ISO')).toHaveValue('800');
    await expect(page.locator('#loadedDate')).toHaveText(loadedDate!);
    await expect(page.getByLabel('Where you got it')).toHaveValue('Gift');
  }

  await choose(page, 'Camera', 'Add camera');
  await expectAddScreen(page);
  await page.getByRole('link', { name: 'Cancel' }).click();
  await expectDraft();

  await choose(page, 'Camera', 'Add camera');
  await saveNewCamera(page, 'Kiev', /^120/);
  await expect(
    page.getByRole('alert').filter({ hasText: 'Kiev' })
  ).toBeVisible();
  await expect(picker(page)).not.toContainText('Kiev');
  await expectDraft();

  // A lost answer, then a list that cannot be read on the way back.
  await choose(page, 'Camera', 'Add camera');
  await page.route('**/api/gear/cameras', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue()
  );
  await saveNewCamera(page, 'F3', /back/i);
  await expect(page.getByRole('status')).toContainText(/confirm whether/i);
  await page.unroute('**/api/gear/cameras');
  await page.route('**/api/gear/cameras', (route) =>
    route.request().method() === 'GET' ? route.abort() : route.continue()
  );
  await page.getByRole('button', { name: 'Add camera' }).click();
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect(retry).toBeVisible();
  await page.unroute('**/api/gear/cameras');
  await retry.click();
  await expect(picker(page)).toContainText('Nikon F3');
  await expectDraft();
  expect(await rolls(page)).toEqual([]);

  await page.getByRole('button', { name: 'Add rolls' }).click();
  await expect(page).toHaveURL(/view=roll/);
  await page.reload();
  const saved = await rolls(page);
  expect(saved).toHaveLength(1);
  expect(saved[0].loading.cameraTitle).toBe('Nikon F3');
});

type Flow = {
  name: string;
  /** Readies the signed-in account and answers the originating form's path. */
  origin: (page: Page) => Promise<string>;
  /** Opens the origin's form, types `value`, then leaves for the creation screen. */
  leave: (page: Page, value: string) => Promise<void>;
  entry: string;
};

async function newRollFlow(page: Page, value: string, status: string) {
  await choose(page, 'Status', status);
  await page.getByLabel('Where you got it').fill(value);
}

/** A roll of the signed-in account in `status`. */
async function rollIn(page: Page, status: 'exposed' | 'developed') {
  await addStock(page);
  const stocks = await (await page.request.get('/api/film-stocks')).json();
  const id = randomUUID();
  await write(page, '/api/film-rolls', {
    ids: [id],
    filmStockId: stocks[0].id,
    format: '135',
    status,
  });
  return `/film/rolls/${id}`;
}

const newRoll = async () => '/film/rolls/new';

const flows: Flow[] = [
  {
    name: 'camera from a new roll',
    origin: newRoll,
    entry: 'Where you got it',
    leave: async (page, value) => {
      await newRollFlow(page, value, 'Loaded');
      await choose(page, 'Camera', 'Add camera');
    },
  },
  {
    name: 'personal stock from a new roll',
    origin: newRoll,
    entry: 'Where you got it',
    leave: async (page, value) => {
      await page.getByLabel('Where you got it').fill(value);
      await page.getByLabel('Film stock').click();
      await page.getByText('Add new film stock').click();
    },
  },
  {
    name: 'lab from a new roll',
    origin: newRoll,
    entry: 'Where you got it',
    leave: async (page, value) => {
      await newRollFlow(page, value, 'Developed');
      await choose(page, 'Development by', 'Lab');
      await page.getByLabel('Lab', { exact: true }).click();
      await page.getByText('Add lab', { exact: true }).click();
    },
  },
  {
    name: 'scanner from a new roll',
    origin: newRoll,
    entry: 'Where you got it',
    leave: async (page, value) => {
      await newRollFlow(page, value, 'Developed');
      await page.getByRole('button', { name: 'Add scan' }).click();
      await choose(page, 'Method', /scanner/i);
      await page.getByLabel('Scanner model').click();
      await page.getByText('Add scanner', { exact: true }).click();
    },
  },
  {
    name: 'lab from development',
    origin: (page) => rollIn(page, 'exposed'),
    entry: 'Lab negative code',
    leave: async (page, value) => {
      await page.getByRole('button', { name: 'Mark developed' }).click();
      await choose(page, 'Development by', 'Lab');
      await page.getByLabel('Lab negative code').fill(value);
      await page.getByLabel('Lab', { exact: true }).click();
      await page.getByText('Add lab', { exact: true }).click();
    },
  },
  {
    name: 'scanner from a scan',
    origin: (page) => rollIn(page, 'developed'),
    entry: 'Notes',
    leave: async (page, value) => {
      await page.getByRole('button', { name: 'Add scan' }).click();
      await choose(page, 'Method', /scanner/i);
      await page.getByLabel('Notes', { exact: true }).fill(value);
      await page.getByLabel('Scanner model').click();
      await page.getByText('Add scanner', { exact: true }).click();
    },
  },
  {
    name: 'scanner from a new lab',
    origin: async () => '/film/labs/new',
    entry: 'Name',
    leave: async (page, value) => {
      await page.getByLabel('Name', { exact: true }).fill(value);
      await page.getByLabel('Add scanner model').click();
      await page.getByText('Add scanner', { exact: true }).click();
    },
  },
];

async function switchTo(
  page: Page,
  from: { email: string },
  to: { email: string; password: string }
) {
  await page.goto('/');
  await signOut(page, from.email);
  await expect(page).toHaveURL(/sign-in/);
  await signIn(page, to.email, to.password);
  await expect(page).not.toHaveURL(/sign-in/);
}

for (const flow of flows)
  test(`draft stays with its account: ${flow.name}`, async ({
    page,
    registeredUser: first,
    otherRegisteredUser: second,
  }) => {
    const entry = () => page.getByLabel(flow.entry, { exact: true });
    const cancel = async () => {
      await expectAddScreen(page);
      await page.getByRole('link', { name: 'Cancel' }).click();
    };
    await signInTo(page, first);
    const origin = await flow.origin(page);
    await page.goto(origin);
    await flow.leave(page, 'Entry of A');
    await expectAddScreen(page);

    await switchTo(page, first, second);
    await page.goto(`${origin}?resumeRoll=1`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('input[value="Entry of A"]')).toHaveCount(0);
    const own = await flow.origin(page);
    await page.goto(own);
    await flow.leave(page, 'Entry of B');
    await cancel();
    await expect(entry()).toHaveValue('Entry of B');

    await switchTo(page, second, first);
    await page.goto(`${origin}?resumeRoll=1`);
    await expect(entry()).toHaveValue('Entry of A');
  });

for (const flow of flows)
  test(`browser Back keeps the draft: ${flow.name}`, async ({
    page,
    registeredUser,
  }) => {
    await signInTo(page, registeredUser);
    const origin = await flow.origin(page);
    await page.goto(origin);
    await flow.leave(page, 'Kept entry');
    await expectAddScreen(page);
    await page.goBack();
    await expect(page.getByLabel(flow.entry, { exact: true })).toHaveValue(
      'Kept entry'
    );
  });

test('a draft without an owner is ignored', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/rolls/new');
  await page.evaluate(() =>
    sessionStorage.setItem(
      'film-roll-draft:/film/rolls/new',
      JSON.stringify({ values: { source: 'Nobody' }, isoEdited: false })
    )
  );
  await page.goto('/film/rolls/new?resumeRoll=1');
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel('Where you got it')).toHaveValue('');
});
