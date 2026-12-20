import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { CreateFilmRollsBody, FilmRoll } from '@roll-bound/contracts';

import { write } from '../support/api';

export async function addStock(page: Page) {
  const id = randomUUID();
  await write(page, '/api/film-stocks', { id, brand: 'Kodak', name: 'Gold' });
  return id;
}

export async function addRolls(
  page: Page,
  filmStockId: string,
  status: CreateFilmRollsBody['status'],
  quantity = 1,
  extra: Partial<CreateFilmRollsBody> = {}
) {
  return write<FilmRoll[]>(page, '/api/film-rolls', {
    ids: Array.from({ length: quantity }, () => randomUUID()),
    filmStockId,
    format: '135',
    status,
    ...extra,
  });
}
