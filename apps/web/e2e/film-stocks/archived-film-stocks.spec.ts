import { expect, test } from './film-stock-fixtures';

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
