import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { CreateFilmRollsBody, FilmRoll } from '@roll-bound/contracts';

import { expect } from '../auth/auth-fixtures';

async function post<Result>(page: Page, path: string, data: object) {
  // The proxy refuses writes whose Origin is not the web app.
  const res = await page.request.post(path, {
    data,
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(res.ok()).toBe(true);
  return (await res.json()) as Result;
}

export async function addStock(page: Page) {
  const id = randomUUID();
  await post(page, '/api/film-stocks', { id, brand: 'Kodak', name: 'Gold' });
  return id;
}

export async function addRolls(
  page: Page,
  filmStockId: string,
  status: CreateFilmRollsBody['status'],
  quantity = 1,
  extra: Partial<CreateFilmRollsBody> = {}
) {
  return post<FilmRoll[]>(page, '/api/film-rolls', {
    ids: Array.from({ length: quantity }, () => randomUUID()),
    filmStockId,
    format: '135',
    status,
    ...extra,
  });
}
