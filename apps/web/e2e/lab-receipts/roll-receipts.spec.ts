import { randomUUID } from 'node:crypto';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { write } from '../support/api';

test('LR12: a roll shows each of its receipts, a roll on none shows no section', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const stock = randomUUID();
  const [onTwo, onNone] = [randomUUID(), randomUUID()];
  const [first, second, unrelated] = [randomUUID(), randomUUID(), randomUUID()];
  await write(page, '/api/film-stocks', {
    id: stock,
    brand: 'Kodak',
    name: 'Gold',
    formats: ['135'],
  });
  await write(page, '/api/film-rolls', {
    ids: [onTwo, onNone],
    filmStockId: stock,
    format: '135',
  });
  const receipt = (id: string, orderCode: string, rollIds: string[]) =>
    write(page, '/api/lab-receipts', {
      id,
      total: { amount: '12.50', currency: 'USD' },
      orderCode,
      rollIds,
    });
  await receipt(first, 'A-1', [onTwo]);
  await receipt(second, 'B-2', [onTwo]);
  await receipt(unrelated, 'C-3', []);

  const section = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByRole('heading', { name: 'Receipts' }) });
  await page.goto(`/film/rolls/${onTwo}`);
  await expect(section.getByRole('listitem')).toHaveCount(2);
  for (const [id, orderCode] of [
    [first, 'A-1'],
    [second, 'B-2'],
  ]) {
    await expect(
      section
        .getByRole('listitem')
        .filter({ hasText: orderCode })
        .getByRole('link')
    ).toHaveAttribute('href', `/film/receipts/${id}/edit`);
  }

  // The card renders from the receipt list, so wait for it before asserting absence.
  const receiptsLoaded = page.waitForResponse('**/api/lab-receipts');
  await page.goto(`/film/rolls/${onNone}`);
  await receiptsLoaded;
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(section).toHaveCount(0);
});
