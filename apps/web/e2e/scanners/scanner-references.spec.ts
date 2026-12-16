import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

async function send(
  page: Page,
  method: 'post' | 'put',
  path: string,
  data: unknown
) {
  const response = await page.request[method](path, {
    headers: { Origin: new URL(page.url()).origin },
    data,
  });
  expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
  return response.json();
}

test('SC6, SC10, SC12 and SC15: labs and scans keep their scanners', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const ids = {
    shared: randomUUID(),
    second: randomUUID(),
    firstLab: randomUUID(),
    secondLab: randomUUID(),
    stock: randomUUID(),
    roll: randomUUID(),
  };
  await send(page, 'post', '/api/scanners', {
    id: ids.shared,
    name: 'Shared scanner',
  });
  await send(page, 'post', '/api/scanners', {
    id: ids.second,
    name: 'Second scanner',
  });
  await send(page, 'post', '/api/labs', {
    id: ids.firstLab,
    name: 'Two scanner lab',
    scannerIds: [ids.shared, ids.second],
  });
  await send(page, 'post', '/api/labs', {
    id: ids.secondLab,
    name: 'One scanner lab',
    scannerIds: [ids.shared],
  });

  // SC6: each lab shows its own list.
  await page.goto(`/film/labs/${ids.firstLab}`);
  await expect(page.getByText(/Shared scanner/)).toContainText(
    'Second scanner'
  );
  await page.goto(`/film/labs/${ids.secondLab}`);
  await expect(page.getByText(/Shared scanner/)).not.toContainText(
    'Second scanner'
  );

  // SC10: developed without a scan is not digitized.
  await send(page, 'post', '/api/film-stocks', {
    id: ids.stock,
    brand: 'Kodak',
    name: 'Reference',
    formats: ['135'],
  });
  await send(page, 'post', '/api/film-rolls', {
    ids: [ids.roll],
    filmStockId: ids.stock,
    format: '135',
  });
  const camera = randomUUID();
  await send(page, 'post', '/api/gear/cameras', {
    id: camera,
    brand: 'Nikon',
    model: 'Reference',
    nickname: null,
    format: 'perBack',
    lensType: 'interchangeable',
    mountId: null,
    builtInLens: null,
  });
  const actions = `/api/film-rolls/${ids.roll}/actions`;
  let roll = await send(page, 'post', actions, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: camera,
    loadedDate: null,
    shootingIso: null,
  });
  roll = await send(page, 'post', actions, {
    action: 'unload',
    expectedVersion: roll.version,
    unloadedDate: null,
    exposedFrames: null,
    shootingNotes: null,
  });
  roll = await send(page, 'post', actions, {
    action: 'markDeveloped',
    expectedVersion: roll.version,
    developmentLabId: null,
    selfDeveloped: true,
    submissionDate: null,
    process: null,
    pushPull: 0,
    negativeCode: null,
    processingNotes: null,
    developedDate: null,
    processingCost: null,
  });
  await page.goto(`/film/rolls/${ids.roll}`);
  await expect(page.getByText('No scans have been recorded.')).toBeVisible();
  await expect(page.getByText('Digitized', { exact: true })).toHaveCount(0);

  // SC12: the scan keeps its scanner, under its current name.
  await send(page, 'post', actions, {
    action: 'addScan',
    expectedVersion: roll.version,
    scan: {
      id: randomUUID(),
      method: 'scanner',
      labId: ids.firstLab,
      selfScanned: false,
      scannerId: ids.shared,
      scanDate: null,
      cost: null,
      notes: null,
    },
  });
  await send(page, 'put', `/api/scanners/${ids.shared}`, {
    name: 'Renamed scanner',
    description: null,
    status: 'archived',
    expectedVersion: 1,
  });
  await page.goto(`/film/labs/${ids.firstLab}/edit`);
  const listed = page
    .getByRole('listitem')
    .filter({ hasText: 'Renamed scanner' });
  await expect(listed).toContainText('Archived');
  await listed.getByRole('button', { name: 'Remove Renamed scanner' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(new RegExp(`/film/labs/${ids.firstLab}$`));
  await expect(page.getByText(/Renamed scanner/)).toHaveCount(0);
  await page.goto(`/film/rolls/${ids.roll}`);
  await expect(page.getByText('Renamed scanner (Archived)')).toBeVisible();

  // SC15: managed from the list, which has no way to a details screen.
  await page.goto('/film/scanners?source=mine');
  const row = page.getByRole('row', { name: /Second scanner/ });
  await expect(row.getByRole('link')).toHaveCount(0);
  await row.getByRole('button', { name: 'Actions for Second scanner' }).click();
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
});
