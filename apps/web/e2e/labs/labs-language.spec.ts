// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { write } from '../support/api';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

async function speak(page: Page, language: 'en' | 'vi') {
  // Answers without a body, so `write` does not fit.
  const response = await page.request.put('/api/account/language', {
    headers: { Origin: new URL(page.url()).origin },
    data: { language },
  });
  expect(response.ok()).toBe(true);
}

const readLab = async (page: Page, id: string) =>
  (await page.request.get(`/api/labs/${id}`)).json();

test('LGL1: a lab saved in either language keeps its values and scanners', async ({
  page,
}) => {
  const scannerId = randomUUID();
  await write(page, '/api/scanners', { id: scannerId, name: 'Kept scanner' });

  await page.goto('/film/labs/new');
  await page.getByLabel('Name', { exact: true }).fill('Riverside Film Lab');
  await page.getByLabel('Country (optional)').fill('Spain');
  await page.getByRole('option', { name: 'Spain' }).click();
  await page.getByLabel('Add scanner model').fill('Kept');
  await page.getByRole('option', { name: /Kept scanner/ }).click();
  await page.getByLabel('Default scanner').click();
  await page.getByRole('option', { name: 'Kept scanner' }).click();
  await page.getByRole('button', { name: 'Add lab', exact: true }).click();
  await expect(page).toHaveURL(/\/film\/labs\/[0-9a-f-]{36}$/, {
    timeout: 20_000,
  });
  const id = page.url().split('/').pop()!;

  await speak(page, 'vi');
  await page.goto('/film/labs?source=mine');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  // The country is searched and shown by its Vietnamese name.
  await page.getByLabel('Tìm lab').fill('Tây Ban Nha');
  await page.getByRole('button', { name: 'Tìm', exact: true }).click();
  await expect(page.getByRole('table')).toContainText('Riverside Film Lab');
  await expect(page.getByRole('table')).toContainText('Tây Ban Nha');
  await expect(page.getByRole('table')).toContainText('0 cuộn đã scan');

  await page.goto(`/film/labs/${id}/edit`);
  await expect(page.getByLabel('Quốc gia (không bắt buộc)')).toHaveValue(
    'Tây Ban Nha'
  );
  await expect(page.getByLabel('Máy scan mặc định')).toContainText(
    'Kept scanner'
  );
  await page.getByLabel('Trang web (không bắt buộc)').fill('http://a.example');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Nhập địa chỉ HTTPS.')).toBeVisible();
  await page.getByLabel('Trang web (không bắt buộc)').fill('');
  await page
    .getByLabel('Thành phố hoặc khu vực (không bắt buộc)')
    .fill('Valencia');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page).toHaveURL(new RegExp(`/film/labs/${id}$`));
  await expect(page.getByText('Kept scanner (Mặc định)')).toBeVisible();

  expect(await readLab(page, id)).toMatchObject({
    name: 'Riverside Film Lab',
    country: 'ES',
    city: 'Valencia',
    scannerIds: [scannerId],
    defaultScannerId: scannerId,
  });

  await speak(page, 'en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByText('Kept scanner (Default)')).toBeVisible();
  await expect(page.getByText('Valencia')).toBeVisible();
});

test('LGL2: a lab and a scanner chosen on a roll stay chosen in either language', async ({
  page,
}) => {
  const ids = {
    scanner: randomUUID(),
    lab: randomUUID(),
    stock: randomUUID(),
    roll: randomUUID(),
    camera: randomUUID(),
  };
  await write(page, '/api/scanners', { id: ids.scanner, name: 'Roll scanner' });
  await write(page, '/api/labs', {
    id: ids.lab,
    name: 'Roll lab',
    scannerIds: [ids.scanner],
  });
  await write(page, '/api/film-stocks', {
    id: ids.stock,
    brand: 'Kodak',
    name: 'Reference',
    formats: ['135'],
  });
  await write(page, '/api/film-rolls', {
    ids: [ids.roll],
    filmStockId: ids.stock,
    format: '135',
  });
  await write(page, '/api/gear/cameras', {
    id: ids.camera,
    brand: 'Nikon',
    model: 'Reference',
    nickname: null,
    format: 'perBack',
    lensType: 'interchangeable',
    mountId: null,
    builtInLens: null,
  });
  const actions = `/api/film-rolls/${ids.roll}/actions`;
  let roll = await write<{ version: number }>(page, actions, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: ids.camera,
    loadedDate: null,
    shootingIso: null,
  });
  roll = await write(page, actions, {
    action: 'unload',
    expectedVersion: roll.version,
    unloadedDate: null,
    exposedFrames: null,
    shootingNotes: null,
  });
  roll = await write(page, actions, {
    action: 'markDeveloped',
    expectedVersion: roll.version,
    developmentLabId: ids.lab,
    selfDeveloped: false,
    submissionDate: null,
    process: null,
    pushPull: 0,
    negativeCode: null,
    processingNotes: null,
    developedDate: null,
    processingCost: null,
  });
  await write(page, actions, {
    action: 'addScan',
    expectedVersion: roll.version,
    scan: {
      id: randomUUID(),
      method: 'scanner',
      labId: ids.lab,
      selfScanned: false,
      scannerId: ids.scanner,
      scanDate: null,
      cost: null,
      notes: null,
    },
  });

  for (const [language, scannerLabel, mine] of [
    ['vi', 'Mẫu máy scan', 'Của tôi'],
    ['en', 'Scanner model', 'Mine'],
  ] as const) {
    await speak(page, language);
    await page.goto(`/film/rolls/${ids.roll}/edit`);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.getByLabel(scannerLabel)).toHaveValue(
      new RegExp(`^Roll scanner \\(${mine}`)
    );
    // The development lab and the scan's lab.
    await expect(page.getByRole('combobox', { name: 'Lab' })).toHaveCount(2);
    for (const lab of await page.getByRole('combobox', { name: 'Lab' }).all()) {
      await expect(lab).toHaveValue(`Roll lab (${mine})`);
    }
  }
});

test('LGL3: another device’s values are shown in the person’s language', async ({
  page,
}) => {
  const id = randomUUID();
  await write(page, '/api/labs', { id, name: 'Conflict lab' });
  await speak(page, 'vi');
  await page.goto(`/film/labs/${id}/edit`);
  await page.getByLabel('Tình trạng hoạt động').click();
  await page.getByRole('option', { name: 'Đóng cửa vĩnh viễn' }).click();
  await page.getByLabel('Scan', { exact: true }).click();
  await page.getByRole('option', { name: 'Không', exact: true }).click();
  await page.getByRole('checkbox', { name: '120', exact: true }).check();
  await page.getByLabel('Quốc gia (không bắt buộc)').fill('Nhật');
  await page.getByRole('option', { name: 'Nhật Bản' }).click();

  await write(
    page,
    `/api/labs/${id}`,
    {
      name: 'Conflict lab',
      operatingStatus: 'temporarilyClosed',
      scanning: 'yes',
      filmFormats: ['135'],
      country: 'ES',
      status: 'active',
      expectedVersion: 1,
    },
    'PUT'
  );
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await page.getByRole('button', { name: 'Giữ thay đổi của tôi' }).click();

  for (const value of ['Tạm đóng cửa', 'Có', '135 (35 mm)', 'Tây Ban Nha']) {
    await expect(
      page.getByText(`Thiết bị khác: ${value}`, { exact: true })
    ).toBeVisible();
  }
});
