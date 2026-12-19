import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

/** Writes through the web app's api proxy, as the signed-in user. */
async function write(
  page: Page,
  path: string,
  data: object,
  method: 'POST' | 'PUT' = 'POST'
) {
  const response = await page.request.fetch(path, {
    method,
    headers: { Origin: new URL(page.url()).origin },
    data,
  });
  expect(response.ok(), await response.text()).toBe(true);
  return response.json();
}

test('traces two identical rolls to their camera and development lab', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const ids = {
    stock: randomUUID(),
    camera: randomUUID(),
    developmentLab: randomUUID(),
    scanningLab: randomUUID(),
    first: randomUUID(),
    second: randomUUID(),
  };
  const camera = {
    brand: 'Nikon',
    model: 'FM2',
    nickname: null,
    format: '35mm',
    lensType: 'interchangeable',
    mountId: null,
    builtInLens: null,
  };
  await write(page, '/api/film-stocks', {
    id: ids.stock,
    brand: 'Kodak',
    name: 'Trace 400',
    formats: ['135'],
  });
  await write(page, '/api/gear/cameras', {
    id: ids.camera,
    ...camera,
  });
  await write(page, '/api/labs', {
    id: ids.developmentLab,
    name: 'Darkroom One',
  });
  await write(page, '/api/labs', { id: ids.scanningLab, name: 'Pixel Two' });
  const [first, second] = await write(page, '/api/film-rolls', {
    ids: [ids.first, ids.second],
    filmStockId: ids.stock,
    format: '135',
  });

  const versions = new Map<string, number>([
    [ids.first, first.version],
    [ids.second, second.version],
  ]);
  const act = async (id: string, action: object) => {
    const roll = await write(page, `/api/film-rolls/${id}/actions`, {
      expectedVersion: versions.get(id),
      ...action,
    });
    versions.set(id, roll.version);
  };
  const loadAndUnload = async (id: string) => {
    await act(id, {
      action: 'load',
      sessionId: randomUUID(),
      cameraId: ids.camera,
      loadedDate: null,
      shootingIso: null,
    });
    await act(id, {
      action: 'unload',
      unloadedDate: null,
      exposedFrames: null,
      shootingNotes: null,
    });
  };
  const development = {
    developmentLabId: null,
    selfDeveloped: false,
    submissionDate: null,
    process: null,
    pushPull: 0,
    negativeCode: null,
    processingNotes: null,
    developedDate: null,
    processingCost: null,
  };
  const addScan = (id: string) =>
    act(id, {
      action: 'addScan',
      scan: {
        id: randomUUID(),
        method: 'unknown',
        labId: ids.scanningLab,
        selfScanned: false,
        scannerId: null,
        scanDate: null,
        cost: null,
        notes: null,
      },
    });
  const row = (shortId: string) =>
    page.getByRole('row').filter({ hasText: shortId });

  await page.goto('/film/rolls?status=all');
  await expect(row(second.shortId)).toContainText('Camera not recorded');

  await loadAndUnload(ids.first);
  await act(ids.first, {
    action: 'sendToLab',
    ...development,
    developmentLabId: ids.developmentLab,
  });
  await addScan(ids.first);
  await loadAndUnload(ids.second);
  await act(ids.second, { action: 'markDeveloped', ...development });
  await addScan(ids.second);
  // An update carries every writable field, so send the saved camera back.
  const {
    id: _id,
    version,
    canDelete: _canDelete,
    loaded: _loaded,
    deleteBlockedBy: _deleteBlockedBy,
    mountName: _mountName,
    ...writable
  } = await (await page.request.get(`/api/gear/cameras/${ids.camera}`)).json();
  await write(
    page,
    `/api/gear/cameras/${ids.camera}`,
    { ...writable, nickname: 'Renamed body', expectedVersion: version },
    'PUT'
  );

  await page.reload();
  await expect(row(first.shortId)).toContainText('Nikon FM2');
  await expect(row(first.shortId)).toContainText('Darkroom One');
  await expect(row(first.shortId)).not.toContainText('Pixel Two');
  await expect(row(second.shortId)).toContainText('Nikon FM2');
  await expect(row(second.shortId)).toContainText('Lab not recorded');
  await expect(row(second.shortId)).not.toContainText('Pixel Two');

  await row(first.shortId)
    .getByRole('link', { name: /Kodak Trace 400/ })
    .click();
  await expect(page).toHaveURL(new RegExp(`/film/rolls/${ids.first}$`));
  await expect(page.getByText(first.shortId)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Nikon FM2' })).toBeVisible();
  await expect(page.getByText('Darkroom One')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/film\/rolls\?status=all$/);

  await row(second.shortId)
    .getByRole('link', { name: /Kodak Trace 400/ })
    .click();
  await expect(page.getByText(second.shortId)).toBeVisible();
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Development by').click();
  await page.getByRole('option', { name: 'Self-developed' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(new RegExp(`/film/rolls/${ids.second}$`));
  await expect(page.getByText('Self-developed')).toBeVisible();
  await page.goto('/film/rolls?status=all');
  await expect(row(second.shortId)).toContainText('Self-developed');
  await expect(row(second.shortId)).toContainText('Nikon FM2');
});
