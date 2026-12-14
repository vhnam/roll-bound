import { randomUUID } from 'node:crypto';

import { createFilmStockSchema, filmStockSchema } from '@roll-bound/contracts';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { cleanupCatalogStock } from './film-stock-fixtures';

const sampleStock = (values: Record<string, unknown> = {}) =>
  filmStockSchema.parse({
    id: randomUUID(),
    brand: 'Kodak',
    name: 'Gold 200',
    scope: 'public',
    status: 'active',
    version: 1,
    boxIso: { min: 200, max: 200 },
    filmType: 'colorNegative',
    formats: ['135'],
    processRecommendations: [{ process: 'C-41' }],
    ...values,
  });

test('users cannot read or write catalog stocks through the proxy', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const list = await page.request.get('/api/admin/film-stocks');
  expect(list.status()).toBe(403);
  expect((await list.json()).code).toBe('FORBIDDEN');
  const create = await page.request.post('/api/admin/film-stocks', {
    data: { id: randomUUID(), brand: 'Kodak', name: 'Gold 200' },
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(create.status()).toBe(403);
  expect((await create.json()).code).toBe('FORBIDDEN');
  const id = randomUUID();
  const detail = await page.request.get(`/api/admin/film-stocks/${id}`);
  expect(detail.status()).toBe(403);
  const update = await page.request.put(`/api/admin/film-stocks/${id}`, {
    data: {
      brand: 'Kodak',
      name: 'Gold 200',
      status: 'active',
      expectedVersion: 1,
    },
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(update.status()).toBe(403);
  expect((await update.json()).code).toBe('FORBIDDEN');
});

test('catalog status, combined filters and sorting survive reload and history', async ({
  page,
  registeredUser,
}) => {
  setRole(registeredUser.email, 'admin');
  await signInTo(page, registeredUser);
  const stocks = [
    sampleStock(),
    sampleStock({
      name: 'Portra 400',
      status: 'archived',
      boxIso: { min: 400, max: 400 },
    }),
    sampleStock({
      brand: 'Ilford',
      name: 'HP5 Plus',
      filmType: 'blackAndWhiteNegative',
      boxIso: { min: 400, max: 400 },
      formats: ['120'],
      processRecommendations: [{ process: 'blackAndWhite' }],
    }),
  ];
  await page.route('**/api/admin/film-stocks', (route) =>
    route.fulfill({ json: stocks })
  );
  await page.goto(
    '/admin/film-stocks?status=archived&search=kodak&type=colorNegative&format=still%3A135&iso=400&process=C-41&sort=boxIso&direction=desc'
  );
  await expect(page.getByRole('row', { name: /Portra 400/ })).toHaveCount(1);
  await expect(
    page.getByRole('row', { name: /Gold 200|HP5 Plus/ })
  ).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('row', { name: /Portra 400/ })).toHaveCount(1);
  await page.getByRole('button', { name: /^Active/ }).click();
  await expect(page).toHaveURL(/status=active/);
  await expect(page.getByRole('row', { name: /Portra 400/ })).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole('row', { name: /Portra 400/ })).toHaveCount(1);
  await page
    .getByRole('button', { name: 'Clear filters', exact: true })
    .first()
    .click();
  await expect(
    page.getByRole('row', { name: /Gold 200|Portra 400|HP5 Plus/ })
  ).toHaveCount(3);
});

test('catalog add guards drafts and recovers a saved stock after a lost response', async ({
  page,
  registeredUser,
}) => {
  setRole(registeredUser.email, 'admin');
  await signInTo(page, registeredUser);
  const original = sampleStock({ name: 'Vision3 500T', status: 'archived' });
  const stocks = [original];
  let creates = 0;
  await page.route('**/api/admin/film-stocks', async (route) => {
    if (route.request().method() === 'POST') {
      const input = createFilmStockSchema.parse(route.request().postDataJSON());
      creates += 1;
      stocks.push(sampleStock(input));
      // The server saved successfully, but its response never reached the browser.
      await route.abort('failed');
    } else {
      await route.fulfill({ json: stocks });
    }
  });
  await page.route('**/api/admin/film-stocks/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1);
    return route.fulfill({ json: stocks.find((stock) => stock.id === id) });
  });
  await page.goto('/admin/film-stocks/new');
  await page.getByLabel('Brand').fill('Cinestill');
  await page.getByLabel('Name', { exact: true }).fill('800T');
  await page.getByRole('link', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await page.getByLabel('Original film stock (optional)').click();
  await page.getByRole('option', { name: 'Kodak Vision3 500T' }).click();
  await page
    .getByRole('button', { name: 'Add catalog stock', exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/film-stocks\/[\w-]+\/edit$/);
  await page.goto('/admin/film-stocks');
  await expect(page.getByRole('row', { name: /Cinestill 800T/ })).toHaveCount(
    1
  );
  expect(creates).toBe(1);
  expect(stocks[1]).toMatchObject({
    scope: 'public',
    brand: 'Cinestill',
    name: '800T',
    originalStockId: original.id,
    filmType: 'colorNegative',
    processRecommendations: [{ process: 'C-41', recommendedShootingIso: null }],
  });
});

test('an administrator creates a public stock that another account discovers in Catalog', async ({
  page,
  browser,
  baseURL,
  registeredUser,
  otherRegisteredUser,
}) => {
  const brand = `E2E catalog ${randomUUID()}`;
  const name = 'Gold 200';
  const photographerContext = await browser.newContext({ baseURL });
  try {
    const photographerPage = await photographerContext.newPage();
    await signInTo(photographerPage, otherRegisteredUser);
    await photographerPage.goto(
      `/film/stocks?source=catalog&search=${encodeURIComponent(brand)}`
    );
    const discoveredStock = photographerPage.getByRole('link', {
      name: `${brand} ${name}`,
      exact: true,
    });
    // Load the catalog before creation to verify visibility on the next load.
    const before = await photographerPage.request.get('/api/film-stocks');
    expect(before.ok()).toBe(true);
    expect(
      filmStockSchema
        .array()
        .parse(await before.json())
        .some((stock) => stock.brand === brand)
    ).toBe(false);

    setRole(registeredUser.email, 'admin');
    await signInTo(page, registeredUser);
    await page.goto('/admin/film-stocks/new');
    await page.getByLabel('Brand').fill(brand);
    await page.getByLabel('Name', { exact: true }).fill(name);
    const createResponse = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/admin/film-stocks' &&
        response.request().method() === 'POST'
    );
    await page
      .getByRole('button', { name: 'Add catalog stock', exact: true })
      .click();
    const response = await createResponse;
    expect(response.status()).toBe(201);
    const saved = filmStockSchema.parse(await response.json());
    expect(saved).toMatchObject({
      brand,
      name,
      scope: 'public',
      status: 'active',
    });
    await expect(page).toHaveURL(/\/admin\/film-stocks\/[\w-]+\/edit$/);

    await photographerPage.reload();
    await expect(discoveredStock).toHaveAttribute(
      'href',
      `/film/stocks/${saved.id}`
    );
    await discoveredStock.click();
    await expect(photographerPage).toHaveURL(`/film/stocks/${saved.id}`);
    const detail = await photographerPage.request.get(
      `/api/film-stocks/${saved.id}`
    );
    expect(detail.ok()).toBe(true);
    expect(filmStockSchema.parse(await detail.json())).toEqual(saved);
  } finally {
    try {
      await photographerContext.close();
    } finally {
      cleanupCatalogStock(brand);
    }
  }
});
