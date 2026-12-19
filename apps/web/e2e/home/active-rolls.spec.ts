import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { FilmRoll } from '@roll-bound/contracts';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';

/** Writes through the web app's api proxy, as the signed-in user. */
async function write<Result>(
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
  return (await response.json()) as Result;
}

/** The viewer's calendar day, `offset` days from today. */
function day(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return new Intl.DateTimeFormat('en-CA').format(date);
}

test('tracks identical rolls while loaded and at the development lab', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const camera = await addCamera(page);
  const ids = {
    stock: randomUUID(),
    developmentLab: randomUUID(),
    scanningLab: randomUUID(),
  };
  await write(page, '/api/film-stocks', {
    id: ids.stock,
    brand: 'Kodak',
    name: 'Home 400',
    formats: ['135'],
  });
  await write(page, '/api/labs', {
    id: ids.developmentLab,
    name: 'Darkroom One',
  });
  await write(page, '/api/labs', { id: ids.scanningLab, name: 'Pixel Two' });

  const addRoll = async (extra: object) => {
    const [roll] = await write<FilmRoll[]>(page, '/api/film-rolls', {
      ids: [randomUUID()],
      filmStockId: ids.stock,
      format: '135',
      ...extra,
    });
    return roll!;
  };
  const loading = {
    cameraId: camera.id,
    loadedDate: null,
    unloadedDate: null,
    exposedFrames: null,
    shootingNotes: null,
  };
  const loaded = await addRoll({
    status: 'loaded',
    shootingIso: 800,
    loading,
  });
  const atLab = {
    status: 'sentToLab',
    developmentLabId: ids.developmentLab,
  };
  const today = await addRoll({ ...atLab, submissionDate: day(0) });
  const older = await addRoll({ ...atLab, submissionDate: day(-3) });
  // Nothing recorded about the submission.
  const unknown = await addRoll({ status: 'sentToLab' });

  const section = (name: string) => page.getByRole('region', { name });
  const item = (name: string, roll: FilmRoll) =>
    section(name).getByRole('listitem').filter({ hasText: roll.shortId });

  await page.goto('/');
  await expect(item('Loaded', loaded)).toContainText('Nikon S2');
  await expect(item('Loaded', loaded)).toContainText('ISO 800');
  await expect(item('Sent to lab', today)).toContainText('Darkroom One');
  await expect(item('Sent to lab', today)).toContainText('0 days');
  await expect(item('Sent to lab', older)).toContainText('3 days');
  await expect(item('Sent to lab', unknown)).toContainText('Lab not recorded');
  await expect(item('Sent to lab', unknown)).toContainText(
    'Submission date not recorded'
  );
  await expect(item('Loaded', today)).toHaveCount(0);

  // A renamed camera leaves the loading's recorded title.
  const {
    id: _id,
    version,
    canDelete: _canDelete,
    loaded: _loaded,
    deleteBlockedBy: _deleteBlockedBy,
    mountName: _mountName,
    ...writable
  } = await (await page.request.get(`/api/gear/cameras/${camera.id}`)).json();
  await write(
    page,
    `/api/gear/cameras/${camera.id}`,
    { ...writable, nickname: 'Renamed body', expectedVersion: version },
    'PUT'
  );
  await page.reload();
  await expect(item('Loaded', loaded)).toContainText('Nikon S2');
  await expect(item('Loaded', loaded)).not.toContainText('Renamed body');

  // Identical titles: the link goes to its own roll.
  await item('Sent to lab', older)
    .getByRole('link', { name: new RegExp(older.shortId) })
    .click();
  await expect(page).toHaveURL(`/film/rolls/${older.id}`);

  // A scan from another lab keeps the roll at its development lab.
  const scanned = await write<FilmRoll>(
    page,
    `/api/film-rolls/${older.id}/actions`,
    {
      action: 'addScan',
      expectedVersion: older.version,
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
    }
  );
  await page.goto('/');
  await expect(item('Sent to lab', older)).toContainText('Darkroom One');
  await expect(item('Sent to lab', older)).not.toContainText('Pixel Two');

  // Development takes it off.
  await write(page, `/api/film-rolls/${older.id}/actions`, {
    action: 'markDeveloped',
    expectedVersion: scanned.version,
    developmentLabId: ids.developmentLab,
    selfDeveloped: false,
    submissionDate: day(-3),
    process: null,
    pushPull: 0,
    negativeCode: null,
    processingNotes: null,
    developedDate: null,
    processingCost: null,
  });
  await page.reload();
  await expect(item('Sent to lab', today)).toHaveCount(1);
  await expect(item('Sent to lab', older)).toHaveCount(0);

  // A status correction in the app brings it back, without a reload of Home.
  await page.goto(`/film/rolls/${older.id}/edit`);
  await page.getByLabel('Status (correction)').click();
  await page.getByRole('option', { name: 'Sent to lab' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(`/film/rolls/${older.id}`);
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(item('Sent to lab', older)).toContainText('3 days');
});
