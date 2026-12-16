import { filmStockSchema, type FilmStock } from '@roll-bound/contracts';

import { expect, stockUpdateBody, test } from './film-stock-fixtures';

test.use({ stockScope: 'personal' });

test('archives a personal stock, restores it from Archived and undoes', async ({
  page,
  stock,
}) => {
  const title = `${stock.brand} ${stock.name}`;
  const tab = (name: string) =>
    page.getByRole('group', { name: 'Source' }).getByRole('button', {
      name: new RegExp(`^${name}`),
    });
  const link = page.getByRole('table').getByRole('link', { name: title });

  await page.goto('/film/stocks?source=mine&archived=true');
  await page.getByRole('button', { name: `Actions for ${title}` }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await expect(link).toHaveCount(0);
  await expect(tab('Archived')).toContainText('1');

  await tab('Archived').click();
  await expect(page).toHaveURL(/source=archived/);
  await page.getByRole('button', { name: `Restore ${title}` }).click();
  await expect(link).toHaveCount(0);
  await expect(tab('Archived')).toContainText('0');
  await expect(tab('Archived')).toBeFocused();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(link).toBeVisible();
  await expect(tab('Archived')).toContainText('1');
});

test('leaves focus alone when a stock is restored elsewhere after a failed restore', async ({
  page,
  stock,
}) => {
  const origin = new URL(page.url()).origin;
  async function update(current: FilmStock, status: FilmStock['status']) {
    const response = await page.request.put(`/api/film-stocks/${current.id}`, {
      headers: { Origin: origin },
      data: { ...stockUpdateBody(current), status },
    });
    expect(response.status()).toBe(200);
    return filmStockSchema.parse(await response.json());
  }
  const archived = await update(stock, 'archived');
  await page.goto('/film/stocks?source=archived');
  const restore = page.getByRole('button', {
    name: `Restore ${stock.brand} ${stock.name}`,
  });
  await expect(restore).toBeVisible();

  // The page's version is now stale, so its restore is turned down.
  const changed = await update(archived, 'archived');
  await restore.click();
  await expect(
    page.getByText('This film stock changed on another device.', {
      exact: false,
    })
  ).toBeVisible();

  const search = page.getByLabel('Search film stocks');
  await search.focus();
  await update(changed, 'active');
  // What coming back to the window does: the list is read again.
  await page.evaluate(() =>
    window.dispatchEvent(new Event('visibilitychange'))
  );
  await expect(restore).toHaveCount(0);
  await expect(search).toBeFocused();
});
