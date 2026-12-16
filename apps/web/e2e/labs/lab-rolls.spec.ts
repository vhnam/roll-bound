import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { cleanupCatalogLab } from './lab-actions';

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

/** A roll sent to the lab, ready to take scans. */
async function sentRoll(page: Page, developmentLabId: string | null) {
  const [stock, camera, roll] = [randomUUID(), randomUUID(), randomUUID()];
  await send(page, 'post', '/api/film-stocks', {
    id: stock,
    brand: 'Kodak',
    name: 'Gold',
    formats: ['135'],
  });
  await send(page, 'post', '/api/gear/cameras', {
    id: camera,
    brand: 'Nikon',
    model: 'FM',
    nickname: null,
    format: 'perBack',
    lensType: 'interchangeable',
    mountId: null,
    builtInLens: null,
  });
  await send(page, 'post', '/api/film-rolls', {
    ids: [roll],
    filmStockId: stock,
    format: '135',
  });
  const actions = `/api/film-rolls/${roll}/actions`;
  let saved = await send(page, 'post', actions, {
    action: 'load',
    sessionId: randomUUID(),
    expectedVersion: 1,
    cameraId: camera,
    loadedDate: null,
    shootingIso: null,
  });
  saved = await send(page, 'post', actions, {
    action: 'unload',
    expectedVersion: saved.version,
    unloadedDate: null,
    exposedFrames: null,
    shootingNotes: null,
  });
  saved = await send(page, 'post', actions, {
    action: 'sendToLab',
    expectedVersion: saved.version,
    developmentLabId,
    selfDeveloped: developmentLabId === null,
    submissionDate: null,
    process: null,
    pushPull: 1,
    negativeCode: null,
    processingNotes: 'Keep me',
    developedDate: null,
    processingCost: null,
  });
  return { id: roll, version: saved.version as number };
}

const addScan = (
  page: Page,
  roll: { id: string; version: number },
  labId: string | null
) =>
  send(page, 'post', `/api/film-rolls/${roll.id}/actions`, {
    action: 'addScan',
    expectedVersion: roll.version,
    scan: {
      id: randomUUID(),
      method: 'unknown',
      labId,
      selfScanned: labId === null,
      scannerId: null,
      scanDate: null,
      cost: null,
      notes: null,
    },
  });

const rollsCard = (page: Page) =>
  page
    .locator('[data-slot="card"]')
    .filter({ hasText: 'Your rolls at this lab' });

test('LB7 and LB9: each lab lists the roll with its role, under its new name', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const [developer, scanner] = [randomUUID(), randomUUID()];
  await send(page, 'post', '/api/labs', { id: developer, name: 'Dev lab' });
  await send(page, 'post', '/api/labs', { id: scanner, name: 'Scan lab' });
  const roll = await sentRoll(page, developer);
  await addScan(page, roll, scanner);

  await page.goto(`/film/labs/${developer}`);
  await expect(rollsCard(page).getByRole('listitem')).toContainText(
    'Developed'
  );
  await page.goto(`/film/labs/${scanner}`);
  await expect(rollsCard(page).getByRole('listitem')).toContainText('Scanned');
  await page.goto('/film/labs?source=mine');
  await expect(page.getByRole('row', { name: /Scan lab/ })).toContainText(
    '1 scanned roll'
  );
  await expect(page.getByRole('row', { name: /Dev lab/ })).toContainText(
    '0 scanned rolls'
  );

  await send(page, 'put', `/api/labs/${developer}`, {
    name: 'Renamed lab',
    developmentProcesses: ['E-6'],
    status: 'active',
    expectedVersion: 1,
  });
  await page.goto(`/film/rolls/${roll.id}`);
  await expect(page.getByText('Renamed lab')).toBeVisible();
  await expect(page.getByText('Scan lab')).toBeVisible();
  await expect(page.getByText('Keep me')).toBeVisible();
});

test('LB4: a lab added while sending a roll is saved with it', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const roll = await sentRoll(page, null);
  // Send to lab and Mark developed share the form and its lab choice.
  await page.goto(`/film/rolls/${roll.id}`);
  await page.getByRole('button', { name: 'Mark developed' }).click();
  await page.getByLabel('Development by').click();
  await page.getByRole('option', { name: 'Lab', exact: true }).click();
  await page.getByLabel('Lab negative code').fill('N-1');
  await page.getByLabel('Lab', { exact: true }).click();
  await page.getByText('Add lab', { exact: true }).click();
  await expect(page).toHaveURL(/\/film\/labs\/new/);
  await page.getByLabel('Name', { exact: true }).fill('Choice lab');
  await page.getByRole('button', { name: 'Add lab', exact: true }).click();

  await expect(page.getByLabel('Lab negative code')).toHaveValue('N-1');
  await expect(page.getByLabel('Lab', { exact: true })).toHaveValue(
    /Choice lab/
  );
  await page.getByRole('button', { name: 'Save as developed' }).click();
  await expect(page.getByText('Choice lab')).toBeVisible();
});

test('LB8: a self-developed, self-scanned roll needs no lab', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const roll = await sentRoll(page, null);
  await addScan(page, roll, null);
  await page.goto(`/film/rolls/${roll.id}`);
  await expect(page.getByText('Self-developed')).toBeVisible();
  await expect(page.getByText('Self', { exact: true })).toBeVisible();
});

test('LB10: rolls keep an archived catalog lab, and notes return with it', async ({
  page,
  registeredUser,
}) => {
  const name = `E2E catalog lab ${randomUUID()}`;
  const id = randomUUID();
  try {
    setRole(registeredUser.email, 'admin');
    await signInTo(page, registeredUser);
    await send(page, 'post', '/api/admin/labs', { id, name });
    await send(page, 'put', `/api/labs/${id}/preference`, {
      notes: 'My private note',
    });
    const roll = await sentRoll(page, id);

    await page.goto(`/admin/labs?search=${encodeURIComponent(name)}`);
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Used on 1 roll.');
    await dialog.getByRole('button', { name: 'Archive' }).click();
    await expect(dialog).toHaveCount(0);

    await page.goto(`/film/rolls/${roll.id}`);
    await expect(page.getByText(name)).toBeVisible();
    await page.goto(`/film/labs/${id}`);
    await expect(page.getByText('This lab was archived.')).toBeVisible();
    await expect(rollsCard(page).getByRole('listitem')).toHaveCount(1);

    await send(page, 'put', `/api/admin/labs/${id}`, {
      name,
      status: 'active',
      expectedVersion: 2,
    });
    await page.reload();
    await expect(page.getByText('My private note')).toBeVisible();
  } finally {
    cleanupCatalogLab(name);
  }
});
