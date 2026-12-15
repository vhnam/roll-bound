import { filmStockSchema } from '@roll-bound/contracts';

import { test, expect, stockUpdateBody } from './film-stock-fixtures';

for (const scope of ['public', 'personal'] as const) {
  test.describe(`${scope} stock editing`, () => {
    test.use({ stockScope: scope });
    const apiPath =
      scope === 'public' ? '/api/admin/film-stocks' : '/api/film-stocks';
    const editPath = (id: string) =>
      scope === 'public'
        ? `/admin/film-stocks/${id}/edit`
        : `/film/stocks/${id}/edit`;
    const savedPath = (id: string) =>
      scope === 'public' ? '/admin/film-stocks' : `/film/stocks/${id}`;

    test('keeps the draft and merges only its changes after a stale save', async ({
      page,
      stock,
    }) => {
      await page.goto(editPath(stock.id));
      await page.getByLabel('Name', { exact: true }).fill('My name');
      const concurrent = await page.request.put(`${apiPath}/${stock.id}`, {
        headers: { Origin: new URL(page.url()).origin },
        data: {
          ...stockUpdateBody(stock),
          name: 'Other name',
          manufacturer: 'Other manufacturer',
        },
      });
      expect(concurrent.status()).toBe(200);
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Save changes', exact: true })
      ).toBeDisabled();
      await page
        .getByRole('button', { name: 'Keep my changes', exact: true })
        .click();
      await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
        'My name'
      );
      await expect(page.getByLabel('Manufacturer (optional)')).toHaveValue(
        'Other manufacturer'
      );
      const beforeSave = filmStockSchema.parse(
        await (await page.request.get(`${apiPath}/${stock.id}`)).json()
      );
      expect(beforeSave).toMatchObject({ name: 'Other name', version: 2 });
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(page).toHaveURL(savedPath(stock.id));
      const saved = filmStockSchema.parse(
        await (await page.request.get(`${apiPath}/${stock.id}`)).json()
      );
      expect(saved).toMatchObject({
        name: 'My name',
        manufacturer: 'Other manufacturer',
        version: 3,
      });
    });

    test('can discard the stale draft and use the latest version without saving', async ({
      page,
      stock,
    }) => {
      await page.goto(editPath(stock.id));
      await page.getByLabel('Name', { exact: true }).fill('My name');
      await page.request.put(`${apiPath}/${stock.id}`, {
        headers: { Origin: new URL(page.url()).origin },
        data: { ...stockUpdateBody(stock), name: 'Latest name' },
      });
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Use latest version', exact: true })
        .click();
      await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
        'Latest name'
      );
      const saved = filmStockSchema.parse(
        await (await page.request.get(`${apiPath}/${stock.id}`)).json()
      );
      expect(saved).toMatchObject({ name: 'Latest name', version: 2 });
    });

    test('confirms a saved edit after its response is lost without sending another write', async ({
      page,
      stock,
    }) => {
      await page.goto(editPath(stock.id));
      let writes = 0;
      await page.route(`**${apiPath}/${stock.id}`, async (route) => {
        if (route.request().method() === 'PUT') {
          writes += 1;
          const response = await route.fetch();
          expect(response.status()).toBe(200);
          await route.abort('failed');
        } else await route.continue();
      });
      await page.getByLabel('Name', { exact: true }).fill('Recovered edit');
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(page).toHaveURL(savedPath(stock.id));
      expect(writes).toBe(1);
      const saved = filmStockSchema.parse(
        await (await page.request.get(`${apiPath}/${stock.id}`)).json()
      );
      expect(saved).toMatchObject({ name: 'Recovered edit', version: 2 });
    });

    test('preserves later typing when an unconfirmed edit is resolved on retry', async ({
      page,
      stock,
    }) => {
      await page.goto(editPath(stock.id));
      let writes = 0;
      let failReads = false;
      await page.route(`**${apiPath}/${stock.id}`, async (route) => {
        if (route.request().method() === 'PUT') {
          writes += 1;
          const response = await route.fetch();
          if (writes === 1) {
            failReads = true;
            expect(response.status()).toBe(200);
            await route.abort('failed');
          } else {
            expect(response.status()).toBe(409);
            await route.fulfill({ response });
          }
        } else if (failReads) await route.abort('failed');
        else await route.continue();
      });
      await page.getByLabel('Name', { exact: true }).fill('Earlier edit');
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Save changes', exact: true })
      ).toBeEnabled();
      await page.getByLabel('Manufacturer (optional)').fill('Later typing');
      failReads = false;
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Save changes', exact: true })
      ).toBeEnabled();
      await expect(page.getByLabel('Manufacturer (optional)')).toHaveValue(
        'Later typing'
      );
      const earlier = filmStockSchema.parse(
        await (await page.request.get(`${apiPath}/${stock.id}`)).json()
      );
      expect(earlier).toMatchObject({
        name: 'Earlier edit',
        manufacturer: null,
        version: 2,
      });
      await page.unroute(`**${apiPath}/${stock.id}`);
      await page
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(page).toHaveURL(savedPath(stock.id));
      const saved = filmStockSchema.parse(
        await (await page.request.get(`${apiPath}/${stock.id}`)).json()
      );
      expect(saved).toMatchObject({
        name: 'Earlier edit',
        manufacturer: 'Later typing',
        version: 3,
      });
    });

    test('archives, restores and undoes status changes without deleting the stock', async ({
      page,
      stock,
    }) => {
      const listPath =
        scope === 'public' ? '/admin/film-stocks' : '/film/stocks';
      await page.goto(`${listPath}?search=${encodeURIComponent(stock.brand)}`);
      const row = page.getByRole('row').filter({
        has: page.getByRole('link', {
          name: `${stock.brand} ${stock.name}`,
          exact: true,
        }),
      });
      await row
        .getByRole('button', {
          name: `Actions for ${stock.brand} ${stock.name}`,
        })
        .click();
      await page
        .getByRole('menuitem', { name: 'Archive', exact: true })
        .click();
      // Only the admin catalog asks for confirmation before archiving.
      if (scope === 'public') {
        await page
          .getByRole('alertdialog')
          .getByRole('button', { name: 'Archive', exact: true })
          .click();
      }
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect
        .poll(
          async () =>
            filmStockSchema.parse(
              await (await page.request.get(`${apiPath}/${stock.id}`)).json()
            ).status
        )
        .toBe('active');
      await row
        .getByRole('button', {
          name: `Actions for ${stock.brand} ${stock.name}`,
        })
        .click();
      await page
        .getByRole('menuitem', { name: 'Archive', exact: true })
        .click();
      // Only the admin catalog asks for confirmation before archiving.
      if (scope === 'public') {
        await page
          .getByRole('alertdialog')
          .getByRole('button', { name: 'Archive', exact: true })
          .click();
      }
      await expect
        .poll(
          async () =>
            filmStockSchema.parse(
              await (await page.request.get(`${apiPath}/${stock.id}`)).json()
            ).status
        )
        .toBe('archived');
      if (scope === 'public') {
        const list = await page.request.get('/api/film-stocks');
        expect(
          filmStockSchema
            .array()
            .parse(await list.json())
            .some((item) => item.id === stock.id)
        ).toBe(false);
        await page.goto(`/film/stocks/${stock.id}`);
        await expect(
          page.getByRole('button', { name: 'Archive', exact: true })
        ).toHaveCount(0);
        await expect(
          page.getByRole('link', { name: 'Edit', exact: true })
        ).toHaveCount(0);
        await page.goto(
          `${listPath}?status=archived&search=${encodeURIComponent(stock.brand)}`
        );
      } else {
        await page.goto(
          `${listPath}?source=mine&archived=true&search=${encodeURIComponent(stock.brand)}`
        );
      }
      await row
        .getByRole('button', {
          name: `Actions for ${stock.brand} ${stock.name}`,
        })
        .click();
      await page
        .getByRole('menuitem', { name: 'Restore', exact: true })
        .click();
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect
        .poll(
          async () =>
            filmStockSchema.parse(
              await (await page.request.get(`${apiPath}/${stock.id}`)).json()
            ).status
        )
        .toBe('archived');
    });
  });
}

test.describe('personal stock controls', () => {
  test.use({ stockScope: 'personal' });

  test('offers filters only when Mine contains at least two values for each field', async ({
    page,
    stock,
  }) => {
    const origin = new URL(page.url()).origin;
    const updated = await page.request.put(`/api/film-stocks/${stock.id}`, {
      headers: { Origin: origin },
      data: {
        ...stockUpdateBody(stock),
        filmType: 'colorNegative',
        formats: ['135'],
        boxIso: { min: 200, max: 200 },
        processRecommendations: [{ process: 'C-41' }],
      },
    });
    expect(updated.status()).toBe(200);
    await page.goto('/film/stocks?source=mine');
    await expect(
      page.getByRole('link', {
        name: `${stock.brand} ${stock.name}`,
        exact: true,
      })
    ).toBeVisible();
    for (const name of [
      'Type: All',
      'Format: All',
      'ISO: All',
      'Process: All',
    ]) {
      await expect(
        page.getByRole('combobox', { name, exact: true })
      ).toHaveCount(0);
    }
    const created = await page.request.post('/api/film-stocks', {
      headers: { Origin: origin },
      data: {
        id: crypto.randomUUID(),
        brand: 'Ilford',
        name: 'HP5 Plus',
        filmType: 'blackAndWhiteNegative',
        formats: ['120'],
        boxIso: { min: 400, max: 400 },
        processRecommendations: [{ process: 'blackAndWhite' }],
      },
    });
    expect(created.status()).toBe(201);
    await page.reload();
    for (const name of [
      'Type: All',
      'Format: All',
      'ISO: All',
      'Process: All',
    ]) {
      await expect(
        page.getByRole('combobox', { name, exact: true })
      ).toHaveCount(1);
    }
  });

  test('offers Undo when archiving or restoring from personal stock details', async ({
    page,
    stock,
  }) => {
    await page.goto(`/film/stocks/${stock.id}`);
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Archive', exact: true })
    ).toBeEnabled();
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Restore', exact: true })
    ).toBeEnabled();
    await page.getByRole('button', { name: 'Restore', exact: true }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect
      .poll(
        async () =>
          filmStockSchema.parse(
            await (
              await page.request.get(`/api/film-stocks/${stock.id}`)
            ).json()
          ).status
      )
      .toBe('archived');
  });
});
