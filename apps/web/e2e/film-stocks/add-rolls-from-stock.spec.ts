import { filmStockSchema } from '@roll-bound/contracts';

import { test, expect, stockUpdateBody } from './film-stock-fixtures';

for (const scope of ['public', 'personal'] as const) {
  test.describe(`${scope} stock Add rolls`, () => {
    test.use({ stockScope: scope });
    const apiPath =
      scope === 'public' ? '/api/admin/film-stocks' : '/api/film-stocks';
    const origin = (url: string) => ({ Origin: new URL(url).origin });

    test('opens the add form with the stock selected, then hides Add rolls once archived', async ({
      page,
      stock,
    }) => {
      const update = await page.request.put(`${apiPath}/${stock.id}`, {
        headers: origin(page.url()),
        data: { ...stockUpdateBody(stock), formats: ['135'] },
      });
      expect(update.status()).toBe(200);
      const active = filmStockSchema.parse(await update.json());

      await page.goto(`/film/stocks/${stock.id}`);
      await page.getByRole('link', { name: 'Add rolls' }).click();
      await expect(page).toHaveURL(`/film/rolls/new?filmStockId=${stock.id}`);
      await expect(page.getByLabel('Film stock')).toHaveValue(
        new RegExp(`^${stock.brand} ${stock.name}`)
      );
      const saved = page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/film-rolls') &&
          response.request().method() === 'POST'
      );
      await page.getByRole('button', { name: 'Add rolls' }).click();
      expect((await (await saved).json())[0].filmStockId).toBe(stock.id);

      const archive = await page.request.put(`${apiPath}/${stock.id}`, {
        headers: origin(page.url()),
        data: { ...stockUpdateBody(active), status: 'archived' },
      });
      expect(archive.status()).toBe(200);
      await page.goto(`/film/stocks/${stock.id}`);
      await expect(
        page.getByRole('heading', { name: `${stock.brand} ${stock.name}` })
      ).toBeVisible();
      await expect(page.getByRole('link', { name: 'Add rolls' })).toHaveCount(
        0
      );
    });
  });
}
