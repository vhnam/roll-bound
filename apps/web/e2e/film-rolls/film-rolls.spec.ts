import { randomUUID } from 'node:crypto';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test('adds and finds rolls of an existing film stock', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Kodak');
  await page.getByLabel('Name').fill('Gold 200');
  await page.getByLabel('Box ISO (optional)').fill('400');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
  await page.goto('/film/rolls');
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await page.getByLabel('Film stock').fill('Gold');
  await page.getByRole('option', { name: /Kodak Gold 200 \(/ }).click();
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('400');
  await page.getByLabel('Shooting ISO').clear();
  await page.getByLabel('Development process').click();
  await page.getByRole('option', { name: 'E-6' }).click();
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('');
  await page.getByLabel('Quantity').fill('2');
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await expect(page.getByRole('link', { name: /Kodak Gold 200/ })).toHaveCount(
    2
  );
  await page.getByRole('button', { name: /Loaded/ }).click();
  await expect(page.getByRole('link', { name: /Kodak Gold 200/ })).toHaveCount(
    0
  );
  await page.getByRole('button', { name: /^All/ }).click();
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('combobox', { name: 'Format: All' }).click();
  await page.getByRole('option', { name: '135', exact: true }).click();
  await expect(page).toHaveURL(/status=all/);
  await expect(page).toHaveURL(/format=135/);
  await page.reload();
  await expect(page.getByRole('link', { name: /Kodak Gold 200/ })).toHaveCount(
    2
  );
  await expect(
    page.getByRole('combobox', { name: 'Format: 135' })
  ).toBeVisible();
  await page
    .getByRole('link', { name: /Kodak Gold 200/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Exposure capacity').fill('36');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/rolls\/[0-9a-f-]{36}$/);
  await expect(page.getByText('36', { exact: true })).toBeVisible();
  await page.route(
    '**/api/film-rolls/*?expectedVersion=*',
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 }
  );
  await page.getByRole('button', { name: 'Delete' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(page).toHaveURL(/\/film\/rolls$/, { timeout: 15000 });
  await expect(page.getByRole('link', { name: /Kodak Gold 200/ })).toHaveCount(
    1
  );
});

test('confirms a lost creation response without creating duplicate rolls', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Ilford');
  await page.getByLabel('Name').fill('HP5');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
  await page.goto('/film/rolls/new');
  await page.getByLabel('Film stock').click();
  await page.getByRole('option', { name: /Ilford HP5 \(/ }).click();
  await page.getByLabel('Quantity').fill('2');
  await page.route(
    '**/api/film-rolls',
    async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await route.fetch();
      await route.abort();
    },
    { times: 1 }
  );
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await page.getByRole('button', { name: 'Check save' }).click();
  await expect(page.getByRole('link', { name: /Ilford HP5/ })).toHaveCount(2);
});

test('offers explicit recovery when only some batch IDs can be found', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Fujifilm');
  await page.getByLabel('Name').fill('Classic');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
  await page.goto('/film/rolls/new');
  await page.getByLabel('Film stock').click();
  await page.getByRole('option', { name: /Fujifilm Classic/ }).click();
  await page.getByLabel('Quantity').fill('2');
  await page.route(
    '**/api/film-rolls',
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 }
  );
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await page.route(
    '**/api/film-rolls/*',
    async (route) =>
      route.fulfill({
        status: 404,
        json: { code: 'NOT_FOUND', message: 'Not found' },
      }),
    { times: 1 }
  );
  await page.getByRole('button', { name: 'Check save' }).click();
  await expect(page.getByRole('link', { name: /^[0-9a-f-]{36}$/ })).toHaveCount(
    2
  );
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Start a new batch' }).click();
  await expect(page.getByLabel('Quantity')).toHaveValue('2');
  await expect(page.getByRole('button', { name: 'Add rolls' })).toBeEnabled();
});

test('groups available rolls without losing counts when searching a single roll', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Kodak');
  await page.getByLabel('Name').fill('Grouped film');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
  await page.goto('/film/rolls/new');
  await page.getByLabel('Film stock').click();
  await page.getByRole('option', { name: /Kodak Grouped film/ }).click();
  await page.getByLabel('Quantity').fill('2');
  await page.getByLabel('Expiry year').fill('2020');
  await page.getByLabel('Expiry month').click();
  await page.getByRole('option', { name: 'January' }).click();
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('combobox', { name: 'View: By roll' }).click();
  await page.getByRole('option', { name: 'By stock' }).click();
  await expect(
    page.getByRole('table', { name: 'Available film by stock' })
  ).toBeVisible();
  const row = page.getByRole('row').filter({ hasText: 'Kodak Grouped film' });
  await expect(row).toContainText('2');
  await expect(row).toContainText('01/2020');
  await page.getByRole('combobox', { name: 'View: By stock' }).click();
  await page.getByRole('option', { name: 'By roll' }).click();
  await expect(page.getByRole('table', { name: 'Film rolls' })).toBeVisible();
  const firstRow = await page
    .getByRole('row')
    .filter({ hasText: 'Kodak Grouped film' })
    .first()
    .innerText();
  const firstId = firstRow.match(/\b[A-Z0-9]{6}\b/)?.[0];
  expect(firstId).toBeDefined();
  await page.getByRole('combobox', { name: 'View: By roll' }).click();
  await page.getByRole('option', { name: 'By stock' }).click();
  await expect(page).toHaveURL(/view=stock/);
  await page.getByLabel('Search film rolls').fill(firstId!);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(row).toContainText('2');
  await row.getByRole('link', { name: /Kodak Grouped film/ }).click();
  await expect(
    page.getByRole('link', { name: /Kodak Grouped film/ })
  ).toHaveCount(1);
});

test('filters expiry without assuming a month for year-only dates', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Ilford');
  await page.getByLabel('Name').fill('Expiry test');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
  const stockId = new URL(page.url()).pathname.split('/')[3];
  const today = new Date();
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  for (const entry of [
    { id: randomUUID(), expiryYear: 2020, expiryMonth: 1 },
    {
      id: randomUUID(),
      expiryYear: nextMonth.getFullYear(),
      expiryMonth: nextMonth.getMonth() + 1,
    },
    { id: randomUUID(), expiryYear: 2020, expiryMonth: null },
    { id: randomUUID(), expiryYear: null, expiryMonth: null },
  ]) {
    const response = await page.request.post('/api/film-rolls', {
      headers: { origin: new URL(page.url()).origin },
      data: {
        ids: [entry.id],
        filmStockId: stockId,
        format: '135',
        expiryYear: entry.expiryYear,
        expiryMonth: entry.expiryMonth,
      },
    });
    expect(response.status()).toBe(201);
  }
  await page.goto('/film/rolls?view=roll&expiry=expired');
  await expect(
    page.getByRole('link', { name: /Ilford Expiry test/ })
  ).toHaveCount(1);
  await page.getByRole('combobox', { name: 'Expiry: Expired' }).click();
  await page.getByRole('option', { name: 'Expires soon', exact: true }).click();
  await expect(page).toHaveURL(/expiry=expiresSoon/);
  await expect(
    page.getByRole('link', { name: /Ilford Expiry test/ })
  ).toHaveCount(1);
  await page.reload();
  await expect(
    page.getByRole('link', { name: /Ilford Expiry test/ })
  ).toHaveCount(1);
  await page.getByRole('combobox', { name: 'Expiry: Expires soon' }).click();
  await page.getByRole('option', { name: 'Unknown', exact: true }).click();
  await expect(page.getByText('2020', { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: /Ilford Expiry test/ })
  ).toHaveCount(1);
});

test('loads a roll and records unloading details', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const ids = { stock: randomUUID(), camera: randomUUID(), roll: randomUUID() };
  await page.evaluate(async ({ stock, camera, roll }) => {
    const post = async (path: string, body: object) => {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`Setup failed: ${response.status}`);
    };
    await post('/api/film-stocks', {
      id: stock,
      brand: 'Ilford',
      name: 'HP5',
      formats: ['135'],
    });
    await post('/api/gear/cameras', {
      id: camera,
      brand: 'Nikon',
      model: 'S2',
      nickname: null,
      format: 'perBack',
      lensType: 'interchangeable',
      mountId: null,
      builtInLens: null,
    });
    await post('/api/film-rolls', {
      ids: [roll],
      filmStockId: stock,
      format: '135',
    });
  }, ids);
  await page.goto(`/film/rolls/${ids.roll}`);
  await page.getByRole('button', { name: 'Load roll' }).click();
  await page.getByLabel('Camera').click();
  await page.getByRole('option', { name: 'Nikon S2' }).click();
  await expect(
    page.getByRole('checkbox', {
      name: 'I confirmed the camera back accepts 135 film',
    })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Save loading' }).click();
  expect(
    (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
      .status
  ).toBe('inStock');
  await page
    .getByRole('checkbox', {
      name: 'I confirmed the camera back accepts 135 film',
    })
    .check();
  await page.route(
    '**/api/film-rolls/*/actions',
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 }
  );
  await page.getByRole('button', { name: 'Save loading' }).click();
  await page.getByRole('button', { name: 'Unload roll' }).click();
  await page.getByLabel('Exposed frames').fill('10');
  await page.getByRole('button', { name: 'Save unloading' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .loading?.exposedFrames
    )
    .toBe(10);
  await page.getByRole('button', { name: 'Send to lab' }).click();
  await page.getByLabel('Lab negative code').fill('N-123');
  await page.getByRole('button', { name: 'Save as sent' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .status
    )
    .toBe('sentToLab');
  await page.getByRole('button', { name: 'Add scan' }).click();
  await page.getByLabel('Method').click();
  await page.getByRole('option', { name: 'Camera', exact: true }).click();
  await page.getByLabel('Notes', { exact: true }).fill('First scan');
  await page.getByRole('button', { name: 'Save scan' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .scans.length
    )
    .toBe(1);
  await page.getByRole('button', { name: 'Add scan' }).click();
  await page.getByLabel('Method').click();
  await page.getByRole('option', { name: 'Unknown', exact: true }).click();
  await page.getByLabel('Scanned by').click();
  await page.getByRole('option', { name: 'Self', exact: true }).click();
  await page.getByRole('button', { name: 'Save scan' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .scans
    )
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          method: 'unknown',
          scannerId: null,
          selfScanned: true,
        }),
        expect.objectContaining({
          method: 'camera',
          scannerId: null,
          notes: 'First scan',
        }),
      ])
    );
  await page.getByRole('button', { name: 'Mark developed' }).click();
  await page.getByLabel('Development by').click();
  await page.getByRole('option', { name: 'Self-developed' }).click();
  await expect(page.getByLabel('Lab negative code')).toHaveValue('N-123');
  await page.getByRole('button', { name: 'Save as developed' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .status
    )
    .toBe('developed');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Exposed frames').fill('1000');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByLabel('Exposed frames')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  expect(
    (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
      .loading.exposedFrames
  ).toBe(10);
  await page.getByLabel('Exposed frames').fill('12');
  const removeScan = page.getByRole('button', { name: 'Remove scan' }).first();
  page.once('dialog', (dialog) => dialog.dismiss());
  await removeScan.click();
  await expect(page.getByRole('button', { name: 'Remove scan' })).toHaveCount(
    2
  );
  page.once('dialog', (dialog) => dialog.accept());
  await removeScan.click();
  await page
    .getByRole('button', { name: 'Remove scan' })
    .first()
    .locator('..')
    .getByLabel('Notes')
    .fill('Corrected scan');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .scans
    )
    .toMatchObject([{ notes: 'Corrected scan' }]);
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .loading?.exposedFrames
    )
    .toBe(12);
  await page.getByRole('button', { name: 'Discard roll' }).click();
  await page.getByLabel('Reason').fill('Fogged');
  await page.getByRole('button', { name: 'Save discard' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .notes
    )
    .toContain('Fogged');
  await page.getByRole('button', { name: 'Return to stock' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .status
    )
    .toBe('inStock');
});

test('starts adding rolls from their stock', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Ilford');
  await page.getByLabel('Name').fill('FP4');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);
  const stockUrl = page.url().replace(/\/edit$/, '');
  await page.goto(stockUrl);
  await page.getByRole('link', { name: 'Add rolls' }).click();
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await expect(page.getByRole('link', { name: /Ilford FP4/ })).toBeVisible();
  await page.getByRole('link', { name: /Ilford FP4/ }).click();
  await page.getByRole('link', { name: 'Ilford FP4', exact: true }).click();
  await expect(page).toHaveURL(stockUrl);
});

test('creates a missing film stock and preserves the roll draft', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/rolls/new');
  const today = await page.evaluate(() =>
    new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
      new Date()
    )
  );
  await expect(page.getByLabel('Date received')).toHaveText(today);
  await page.getByLabel('Exposure capacity').fill('24');
  await page.getByLabel('Quantity').fill('2');
  await page.getByLabel('Date received').click();
  await page.getByRole('button', { name: 'Clear date' }).click();
  await page.getByLabel('Film stock').fill('No such stock');
  await page.getByRole('option', { name: 'Add new film stock' }).click();
  await page.getByLabel('Brand').fill('Ilford');
  await page.getByLabel('Name').fill('Delta 400');
  await page.getByLabel('Box ISO (optional)').fill('400');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/rolls\/new\?/);
  await expect(page.getByLabel('Date received')).toHaveText('Pick a date');
  await expect(page.getByLabel('Exposure capacity')).toHaveValue('24');
  await expect(page.getByLabel('Quantity')).toHaveValue('2');
  await expect(page.getByLabel('Shooting ISO')).toHaveValue('400');
  await page.getByLabel('Price per roll').fill('12.50');
  await page.getByLabel('Currency').fill('US Dollar');
  await page.getByRole('option', { name: 'USD', exact: true }).click();
  const savedRolls = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/film-rolls') &&
      response.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Add rolls' }).click();
  const rolls = await (await savedRolls).json();
  expect(rolls[0].purchasePrice).toEqual({ amount: '12.50', currency: 'USD' });
  expect(rolls[0].receivedDate).toBeNull();
  await expect(
    page.getByRole('link', { name: /Ilford Delta 400/ })
  ).toHaveCount(2);
});

test('validates roll fields before creating a roll', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/rolls/new');
  await page.getByLabel('Exposure capacity').fill('1000');
  await page.getByLabel('Quantity').fill('101');
  await page.getByLabel('Price per roll').fill('12.50');
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await expect(page.getByLabel('Film stock')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await expect(page.getByLabel('Exposure capacity')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await expect(page.getByLabel('Quantity')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await expect(page.getByLabel('Currency')).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await expect(page).toHaveURL(/\/film\/rolls\/new/);
});

test('scan lab defaults are references and adding a scanner restores the draft', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const ids = {
    stock: randomUUID(),
    camera: randomUUID(),
    roll: randomUUID(),
    scanner: randomUUID(),
    lab: randomUUID(),
  };
  const post = async (path: string, data: object) => {
    const response = await page.request.post(path, {
      headers: { Origin: new URL(page.url()).origin },
      data,
    });
    expect(response.ok()).toBeTruthy();
    return response.json();
  };
  await post('/api/film-stocks', {
    id: ids.stock,
    brand: 'Kodak',
    name: 'Test',
    formats: ['135'],
  });
  await post('/api/gear/cameras', {
    id: ids.camera,
    brand: 'Nikon',
    model: 'Test',
    nickname: null,
    format: 'perBack',
    lensType: 'interchangeable',
    mountId: null,
    builtInLens: null,
  });
  await post('/api/scanners', { id: ids.scanner, name: 'Lab default scanner' });
  await post('/api/labs', {
    id: ids.lab,
    name: 'Scan test lab',
    scannerIds: [ids.scanner],
    defaultScannerId: ids.scanner,
  });
  await post('/api/film-rolls', {
    ids: [ids.roll],
    filmStockId: ids.stock,
    format: '135',
  });
  let roll = await post(`/api/film-rolls/${ids.roll}/actions`, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: ids.camera,
    loadedDate: null,
    shootingIso: null,
  });
  roll = await post(`/api/film-rolls/${ids.roll}/actions`, {
    action: 'unload',
    expectedVersion: roll.version,
    unloadedDate: null,
    exposedFrames: null,
    shootingNotes: null,
  });
  await post(`/api/film-rolls/${ids.roll}/actions`, {
    action: 'sendToLab',
    expectedVersion: roll.version,
    developmentLabId: null,
    selfDeveloped: false,
    submissionDate: null,
    process: null,
    pushPull: 0,
    negativeCode: null,
    processingNotes: null,
    developedDate: null,
    processingCost: null,
  });
  await page.goto(`/film/rolls/${ids.roll}`);
  await page.getByRole('button', { name: 'Add scan' }).click();
  await page.getByLabel('Method').click();
  await page.getByRole('option', { name: 'Scanner', exact: true }).click();
  await page.getByLabel('Scanned by').click();
  await page.getByRole('option', { name: 'Lab', exact: true }).click();
  await page.getByLabel('Lab', { exact: true }).fill('Scan test lab');
  await page.getByRole('option', { name: /Scan test lab/ }).click();
  await expect(page.getByLabel('Scanner model')).toHaveValue('');
  await page.getByLabel('Scanner model').click();
  await expect(
    page.getByRole('option', {
      name: /Lab default scanner.*Default at this lab/,
    })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Save scan' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .scans
    )
    .toMatchObject([{ labId: ids.lab, scannerId: null }]);
  await page.getByRole('button', { name: 'Add scan' }).click();
  await page.getByLabel('Method').click();
  await page.getByRole('option', { name: 'Scanner', exact: true }).click();
  await page.getByLabel('Notes', { exact: true }).fill('Keep this draft');
  await page.getByLabel('Scanner model').click();
  await page.getByRole('option', { name: 'Add scanner' }).click();
  await page.getByLabel('Name', { exact: true }).fill('New personal scanner');
  await page.getByRole('button', { name: 'Add scanner', exact: true }).click();
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue(
    'Keep this draft'
  );
  await expect(page.getByLabel('Scanner model')).toHaveValue(
    /New personal scanner/
  );
  await page.getByRole('button', { name: 'Save scan' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${ids.roll}`)).json())
          .scans
    )
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scannerName: 'New personal scanner',
          notes: 'Keep this draft',
        }),
      ])
    );
});

test('records a developed roll from the past, then corrects its status', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const stock = await page.request.post('/api/film-stocks', {
    headers: { Origin: new URL(page.url()).origin },
    data: {
      id: randomUUID(),
      brand: 'Kodak',
      name: 'Past 400',
      formats: ['135'],
    },
  });
  const camera = await page.request.post('/api/gear/cameras', {
    headers: { Origin: new URL(page.url()).origin },
    data: {
      id: randomUUID(),
      brand: 'Canon',
      model: 'AE-1',
      nickname: null,
      format: '35mm',
      lensType: 'interchangeable',
      mountId: null,
      builtInLens: null,
      ownership: 'previouslyOwned',
    },
  });
  expect(stock.ok() && camera.ok()).toBe(true);
  await page.goto(`/film/rolls/new?filmStockId=${(await stock.json()).id}`);
  await page.getByLabel('Status').click();
  await page.getByRole('option', { name: 'Developed' }).click();
  await page.getByLabel('Camera').click();
  await page.getByRole('option', { name: /Canon AE-1/ }).click();
  await page.getByLabel('Development by').click();
  await page.getByRole('option', { name: 'Self-developed' }).click();
  await page.getByLabel('Exposed frames').fill('24');
  await page.getByRole('button', { name: 'Add scan' }).click();
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await page.getByRole('link', { name: /Kodak Past 400/ }).click();
  await expect(page.getByText('(Previously owned)')).toBeVisible();
  await expect(page.getByText('Digitized', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Status (correction)').click();
  await page.getByRole('option', { name: 'Exposed' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/film\/rolls\/[0-9a-f-]{36}$/);
  await expect(page.getByText('Exposed', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Canon AE-1' })).toBeVisible();
});

test('suggests where earlier rolls came from', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Kodak');
  await page.getByLabel('Name').fill('Gold 200');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);

  await page.goto('/film/rolls/new');
  await page.getByLabel('Film stock').fill('Gold');
  await page.getByRole('option', { name: /Kodak Gold 200 \(/ }).click();
  await page.getByLabel('Where you got it').fill('B&H Photo');
  await page.getByRole('button', { name: 'Add rolls' }).click();
  await expect(page).toHaveURL(/\/film\/rolls(\?.*)?$/);

  await page.goto('/film/rolls/new');
  const source = page.getByLabel('Where you got it');
  await source.pressSequentially('pho');
  await page.getByRole('option', { name: 'B&H Photo' }).click();
  await expect(source).toHaveValue('B&H Photo');
  // Any other text is kept as typed.
  await source.fill('Gift');
  await source.blur();
  await expect(source).toHaveValue('Gift');
});
