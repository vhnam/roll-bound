import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';

async function post(page: Page, path: string, data: object) {
  // The proxy refuses writes whose Origin is not the web app.
  const res = await page.request.post(path, {
    data,
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(res.ok()).toBe(true);
}

test('warns about available film that expires within three months and opens those rolls', async ({
  page,
  registeredUser,
}) => {
  // The warning period then ends on April 30: April is in, May is out.
  // A past date, because the api refuses a loading date after its own today.
  await page.clock.setFixedTime(new Date(2026, 0, 31, 12));
  await signInTo(page, registeredUser);
  const stock = randomUUID();
  await post(page, '/api/film-stocks', {
    id: stock,
    brand: 'Kodak',
    name: 'Gold',
    formats: ['135', '120'],
  });
  await addCamera(page, { format: '120' });

  const addRoll = async (
    format: '135' | '120',
    expiryYear: number | null,
    expiryMonth: number | null
  ) => {
    const id = randomUUID();
    await post(page, '/api/film-rolls', {
      ids: [id],
      filmStockId: stock,
      format,
      expiryYear,
      expiryMonth,
    });
    return id;
  };
  await addRoll('135', 2026, 4);
  await addRoll('135', 2026, 2);
  await addRoll('135', 2026, 5);
  await addRoll('135', 2025, 12);
  await addRoll('135', 2026, null);
  await addRoll('135', null, null);
  const medium = await addRoll('120', 2026, 3);

  await page.goto('/');
  const section = page.getByRole('region', { name: 'Shoot first' });
  const small = section.getByRole('link', { name: /Kodak Gold · 135/ });
  await expect(small).toContainText('2 rolls · earliest expiry 02/2026');
  await expect(
    section.getByRole('link', { name: /Kodak Gold · 120/ })
  ).toContainText('1 roll · earliest expiry 03/2026');

  await small.click();
  await expect(page).toHaveURL(
    `/film/rolls?stock=${stock}&format=135&expiry=expiresSoon`
  );
  await expect(
    page.getByRole('button', { name: /^Available/ })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: /Kodak Gold/ })).toHaveCount(2);
  await expect(page.getByText('04/2026')).toBeVisible();
  await expect(page.getByText('02/2026')).toBeVisible();

  // Loading the only 120 roll takes its group off Home without a reload.
  await page.goto(`/film/rolls/${medium}`);
  await page.getByRole('button', { name: 'Load roll' }).click();
  await page.getByLabel('Camera').click();
  await page.getByRole('option', { name: 'Nikon S2' }).click();
  await page.getByRole('button', { name: 'Save loading' }).click();
  await expect(page.getByRole('button', { name: 'Unload roll' })).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(small).toBeVisible();
  await expect(
    section.getByRole('link', { name: /Kodak Gold · 120/ })
  ).toHaveCount(0);
});
