import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import en from '#/i18n/messages/en.json' with { type: 'json' };
import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { write } from '../support/api';

async function choose(page: Page, field: string, option: string) {
  await page.getByRole('combobox', { name: field, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

const read = async <Result>(page: Page, path: string) =>
  (await (await page.request.get(path)).json()) as Result;

type Roll = Record<string, unknown> & {
  id: string;
  version: number;
  status: string;
};

for (const [language, text] of Object.entries({ en, vi })) {
  test(`a roll is tracked from entry to development in ${language}`, async ({
    page,
    registeredUser,
  }) => {
    test.setTimeout(90_000);
    const rolls = text.filmRolls;
    const button = (name: string) =>
      page.getByRole('button', { name, exact: true });
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium' });

    await signInTo(page, registeredUser);
    const origin = new URL(page.url()).origin;
    await page
      .context()
      .addCookies([
        { name: 'roll_bound.language', value: language, url: origin },
      ]);
    const stockId = randomUUID();
    await write(page, '/api/film-stocks', {
      id: stockId,
      brand: 'Ilford',
      name: 'HP5 Plus',
      formats: ['135'],
    });
    await write(page, '/api/labs', { id: randomUUID(), name: 'Dev lab' });

    // Create the roll.
    await page.goto('/film/rolls/new');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await page.getByLabel(rolls.form.filmStock).fill('HP5');
    await page.getByRole('option', { name: /Ilford HP5 Plus \(/ }).click();
    await page.getByLabel(rolls.form.source).fill('Gift from a friend');
    await button(rolls.form.addTitle).click();
    await page.getByRole('link', { name: /Ilford HP5 Plus/ }).click();
    await expect(page).toHaveURL(/\/film\/rolls\/[0-9a-f-]{36}$/);
    const rollUrl = page.url();
    const rollId = rollUrl.split('/').at(-1)!;
    const saved = () => read<Roll>(page, `/api/film-rolls/${rollId}`);
    const status = async () => (await saved()).status;

    // Add the missing camera from the loading draft: cancel first, then save.
    const toAddCamera = async () => {
      await choose(page, rolls.loading.camera, rolls.loading.addCamera);
      await expect(page).toHaveURL(/returnToRoll=/);
    };
    const iso = page.getByLabel(rolls.loading.shootingIso);
    await button(rolls.loading.load).click();
    await iso.fill('800');
    await toAddCamera();
    await page
      .getByRole('link', { name: text.common.cancel, exact: true })
      .click();
    await expect(iso).toHaveValue('800');
    expect(await status()).toBe('inStock');

    await toAddCamera();
    await page.getByLabel(text.cameras.form.brand).fill('Nikon');
    await page.getByLabel(text.cameras.form.model).fill('F3');
    await choose(
      page,
      text.cameras.form.format,
      text.common.filmFormat['35mm']
    );
    await page
      .getByRole('radio', { name: text.cameras.lensType.interchangeable })
      .click();
    await page
      .getByRole('combobox', {
        name: text.cameras.lensFields.mount,
        exact: true,
      })
      .click();
    await page
      .getByRole('option', { name: text.cameras.lensFields.unknownMount })
      .click();
    await button(text.cameras.form.addTitle).click();
    await expect(
      page.getByRole('combobox', { name: rolls.loading.camera, exact: true })
    ).toContainText('Nikon F3');
    await expect(iso).toHaveValue('800');

    await button(rolls.loading.saveLoading).click();
    await expect.poll(status).toBe('loaded');

    await button(rolls.loading.unload).click();
    await page.getByLabel(rolls.loading.exposedFrames).fill('24');
    await button(rolls.loading.saveUnloading).click();
    await expect.poll(status).toBe('exposed');

    await button(rolls.development.sendToLab).click();
    // Refused without a lab.
    await choose(page, rolls.form.developmentBy, rolls.form.providerLab);
    await button(rolls.development.saveAsSent).click();
    await expect(page.getByText(rolls.development.labRequired)).toBeVisible();
    await page.getByLabel(rolls.form.lab, { exact: true }).click();
    await page.getByRole('option', { name: /Dev lab/ }).click();
    await button(rolls.development.saveAsSent).click();
    await expect.poll(status).toBe('sentToLab');

    await button(rolls.scans.add).click();
    await choose(page, rolls.scans.method, text.labels.scanMethod.camera);
    await choose(page, rolls.scans.scannedBy, rolls.scans.providerSelf);
    await button(rolls.scans.save).click();
    await expect.poll(async () => (await saved()).scans).toHaveLength(1);
    expect(await status()).toBe('sentToLab');

    await button(rolls.development.markDeveloped).click();
    await choose(page, rolls.form.process, text.labels.process.blackAndWhite);
    await page.locator('#developedDate').click();
    await button(text.ui.today).click();
    await page.getByLabel(rolls.form.processingCost).fill('150000');
    await page.getByLabel(rolls.development.currency).fill('VND');
    await button(rolls.development.saveAsDeveloped).click();
    await expect.poll(status).toBe('developed');

    await page.reload();
    const price = new Intl.NumberFormat(language, {
      style: 'currency',
      currency: 'VND',
    }).format(150000);
    await expect(page.getByText(price)).toBeVisible();
    await expect(page.getByText(date.format(new Date())).first()).toBeVisible();
    await expect(
      page.getByText(text.labels.process.blackAndWhite)
    ).toBeVisible();
    expect(await saved()).toMatchObject({
      id: rollId,
      source: 'Gift from a friend',
      process: 'blackAndWhite',
      stock: { brand: 'Ilford', name: 'HP5 Plus' },
      loading: { cameraTitle: 'Nikon F3', exposedFrames: 24 },
      processingCost: { amount: '150000', currency: 'VND' },
      scans: [{ method: 'camera', selfScanned: true }],
    });

    // Recovery and validation on the edit screen, with a roll shot in the past.
    const [camera] = await read<{ id: string }[]>(page, '/api/gear/cameras');
    const oldId = randomUUID();
    const oldRoll = {
      filmStockId: stockId,
      format: '135',
      status: 'exposed',
    };
    await write(page, '/api/film-rolls', {
      ...oldRoll,
      ids: [oldId],
      loading: {
        cameraId: camera!.id,
        loadedDate: '2026-01-10',
        unloadedDate: '2026-01-12',
        exposedFrames: null,
        shootingNotes: null,
      },
    });
    await page.goto(`/film/rolls/${oldId}/edit`);
    await expect(page.getByLabel(rolls.form.source)).toBeVisible();
    await write(
      page,
      `/api/film-rolls/${oldId}`,
      {
        ...oldRoll,
        process: 'blackAndWhite',
        expectedVersion: 1,
        exposureCapacity: null,
        notes: null,
        receivedDate: null,
        source: null,
        purchasePrice: null,
        expiryYear: null,
        expiryMonth: null,
        shootingIso: null,
        developmentLabId: null,
        selfDeveloped: false,
        submissionDate: null,
        pushPull: 0,
        negativeCode: null,
        processingNotes: null,
        developedDate: null,
        processingCost: null,
      },
      'PUT'
    );
    await choose(page, rolls.form.process, text.labels.process.blackAndWhite);
    await choose(page, rolls.form.process, text.labels.process['E-6']);
    await button(rolls.form.saveChanges).click();
    await button(text.form.conflict.keepMine).click();
    await expect(page.getByText(text.form.conflict.keepMine)).toBeHidden();

    await page.locator('#loadedDate').click();
    await button(text.ui.today).click();
    await button(rolls.form.saveChanges).click();
    await expect(
      page.getByText(rolls.validation.unloadedBeforeLoaded)
    ).toBeVisible();
  });
}
