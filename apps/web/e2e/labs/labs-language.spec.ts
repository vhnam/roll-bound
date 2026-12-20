// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import en from '#/i18n/messages/en.json' with { type: 'json' };
import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { setAccountLanguage, write } from '../support/api';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

const readLab = async (page: Page, id: string) =>
  (await page.request.get(`/api/labs/${id}`)).json();

for (const { language, later, messages, spain, search } of [
  { language: 'en', later: 'vi', messages: en, spain: 'Spain', search: 'Spa' },
  {
    language: 'vi',
    later: 'en',
    messages: vi,
    spain: 'Tây Ban Nha',
    search: 'Tây Ban',
  },
] as const) {
  const labs = messages.labs;
  const after = later === 'en' ? en : vi;
  const spainAfter = later === 'en' ? 'Spain' : 'Tây Ban Nha';

  test(`LGL1: a lab saved and found in ${language} keeps its values in ${later}`, async ({
    page,
  }) => {
    const scannerId = randomUUID();
    await write(page, '/api/scanners', { id: scannerId, name: 'Kept scanner' });
    await setAccountLanguage(page, language);

    await page.goto('/film/labs/new');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await page
      .getByLabel(labs.name, { exact: true })
      .fill('Riverside Film Lab');
    await page.getByLabel(labs.country).fill(search);
    await page.getByRole('option', { name: spain }).click();
    await page.getByLabel(labs.addScannerModel).fill('Kept');
    await page.getByRole('option', { name: /Kept scanner/ }).click();
    await page.getByLabel(labs.defaultScanner).click();
    await page.getByRole('option', { name: 'Kept scanner' }).click();
    await page.getByRole('button', { name: labs.add, exact: true }).click();
    await expect(page).toHaveURL(/\/film\/labs\/[0-9a-f-]{36}$/, {
      timeout: 20_000,
    });
    const id = page.url().split('/').pop()!;

    // The country is searched and shown by its name in the language.
    await page.goto('/film/labs?source=mine');
    await page.getByLabel(labs.searchLabel).fill(spain);
    await page
      .getByRole('button', { name: messages.list.search, exact: true })
      .click();
    await expect(page.getByRole('table')).toContainText('Riverside Film Lab');
    await expect(page.getByRole('table')).toContainText(spain);

    await page.goto(`/film/labs/${id}/edit`);
    await expect(page.getByLabel(labs.country)).toHaveValue(spain);
    await expect(page.getByLabel(labs.defaultScanner)).toContainText(
      'Kept scanner'
    );
    await page.getByLabel(labs.website).fill('http://a.example');
    await page.getByRole('button', { name: labs.saveChanges }).click();
    await expect(page.getByText(labs.httpsAddress)).toBeVisible();
    await page.getByLabel(labs.website).fill('');
    await page.getByLabel(labs.city).fill('Valencia');
    await page.getByRole('button', { name: labs.saveChanges }).click();
    await expect(page).toHaveURL(new RegExp(`/film/labs/${id}$`));
    await expect(
      page.getByText(`Kept scanner (${labs.default})`)
    ).toBeVisible();

    expect(await readLab(page, id)).toMatchObject({
      name: 'Riverside Film Lab',
      country: 'ES',
      city: 'Valencia',
      scannerIds: [scannerId],
      defaultScannerId: scannerId,
    });

    await setAccountLanguage(page, later);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', later);
    await expect(
      page.getByText(`Kept scanner (${after.labs.default})`)
    ).toBeVisible();
    await expect(page.getByText('Valencia')).toBeVisible();
    await expect(page.getByText(spainAfter)).toBeVisible();
  });
}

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
    await setAccountLanguage(page, language);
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
  const mine = randomUUID();
  const theirs = randomUUID();
  await write(page, '/api/scanners', { id: mine, name: 'My scanner' });
  await setAccountLanguage(page, 'vi');
  await page.goto(`/film/labs/${id}/edit`);
  await page.getByLabel('Thêm mẫu máy scan').fill('My');
  await page.getByRole('option', { name: /My scanner/ }).click();
  await page.getByLabel('Máy scan mặc định').click();
  await page.getByRole('option', { name: 'My scanner' }).click();
  // Added on the other device, after this screen listed the scanners.
  await write(page, '/api/scanners', { id: theirs, name: 'Their scanner' });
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
      scannerIds: [theirs],
      defaultScannerId: theirs,
      status: 'active',
      expectedVersion: 1,
    },
    'PUT'
  );
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await page.getByRole('button', { name: 'Giữ thay đổi của tôi' }).click();

  for (const value of [
    'Tạm đóng cửa',
    'Có',
    '135 (35 mm)',
    'Tây Ban Nha',
    'Their scanner',
  ]) {
    await expect(
      page.getByText(`Thiết bị khác: ${value}`, { exact: true }).first()
    ).toBeVisible();
  }
});
