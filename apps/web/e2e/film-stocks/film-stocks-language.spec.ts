import { randomUUID } from 'node:crypto';

import { filmStockSchema } from '@roll-bound/contracts';

import en from '#/i18n/messages/en.json' with { type: 'json' };
import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { expect, stockUpdateBody, test } from './film-stock-fixtures';

for (const [language, messages] of [
  ['en', en],
  ['vi', vi],
] as const) {
  const stocks = messages.filmStocks;
  const roll = messages.filmRolls.form;

  test.describe(`film stocks in ${language}`, () => {
    test.beforeEach(async ({ page, stock: _signedIn }) => {
      const response = await page.request.put('/api/account/language', {
        headers: { Origin: new URL(page.url()).origin },
        data: { language },
      });
      expect(response.ok()).toBe(true);
    });

    test('finds a catalog stock, creates a personal one from a roll draft and resumes the draft', async ({
      page,
      stock,
    }) => {
      await page.goto('/film/stocks');
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await page.getByLabel(stocks.searchLabel).fill(stock.brand);
      await page.getByRole('link', { name: `${stock.brand} Gold 200` }).click();
      await expect(
        page.getByText(stocks.processesRow, { exact: true })
      ).toBeVisible();

      await page.goto('/film/rolls/new');
      await page.getByLabel(roll.exposureCapacity, { exact: true }).fill('36');
      await page.getByLabel(roll.filmStock).click();
      await page.getByRole('option', { name: roll.addStock }).click();
      await expect(page).toHaveURL(/\/film\/stocks\/new\?returnToRoll=/);

      const add = page.getByRole('button', { name: stocks.add });
      await add.click();
      await expect(page.getByText(stocks.brandRequired)).toBeVisible();
      const brand = `E2E draft ${randomUUID()}`;
      await page.getByLabel(stocks.brand, { exact: true }).fill(brand);
      await page.getByLabel(stocks.name, { exact: true }).fill('My Stock');
      await page
        .getByRole('checkbox', {
          name: messages.labels.stillFormat['135'],
          exact: true,
        })
        .check();
      await add.click();

      await expect(page).toHaveURL(/\/film\/rolls\/new\?.*filmStockId=/);
      await expect(page.getByLabel(roll.filmStock)).toHaveValue(
        `${brand} My Stock (${roll.mine})`
      );
      await expect(
        page.getByLabel(roll.exposureCapacity, { exact: true })
      ).toHaveValue('36');
    });
  });

  test.describe(`film stock save conflict in ${language}`, () => {
    test.use({ stockScope: 'personal' });

    test('names what the other device changed, not its codes', async ({
      page,
      stock,
    }) => {
      const origin = new URL(page.url()).origin;
      await page.request.put('/api/account/language', {
        headers: { Origin: origin },
        data: { language },
      });
      await page.goto(`/film/stocks/${stock.id}/edit`);
      // Both sides change the film type, so the other device's value is noted.
      await page.getByLabel(stocks.filmType).click();
      await page
        .getByRole('option', { name: messages.labels.filmType.other })
        .click();
      const concurrent = await page.request.put(
        `/api/film-stocks/${stock.id}`,
        {
          headers: { Origin: origin },
          data: {
            ...stockUpdateBody(filmStockSchema.parse(stock)),
            filmType: 'colorReversal',
          },
        }
      );
      expect(concurrent.status()).toBe(200);
      await page.getByRole('button', { name: stocks.saveChanges }).click();
      await page
        .getByRole('button', { name: messages.form.conflict.keepMine })
        .click();
      await expect(
        page.getByText(
          `${messages.form.save.otherDevice}: ${messages.labels.filmType.colorReversal}`
        )
      ).toBeVisible();
    });
  });
}
