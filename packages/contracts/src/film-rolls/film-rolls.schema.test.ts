import { describe, expect, it } from 'vitest';

import {
  filmRollActionSchema,
  createFilmRollsSchema,
  updateFilmRollSchema,
} from './film-rolls.schema';

const stockId = 'f8e7f05b-c46b-470e-b55b-33ee67dd544a';
const rollId = 'f596cf84-ab1d-4b0c-9cd9-f6cc4b40e4e6';

describe('film roll creation', () => {
  it('accepts a roll with only its stock and format', () => {
    const result = createFilmRollsSchema.safeParse({
      ids: [rollId],
      filmStockId: stockId,
      format: '135',
    });
    expect(result.success).toBe(true);
  });

  it('requires all fields when updating a roll', () => {
    expect(
      updateFilmRollSchema.safeParse({
        filmStockId: stockId,
        format: '135',
        expectedVersion: 1,
      }).success
    ).toBe(false);
  });

  it('rejects duplicate creation IDs', () => {
    const result = createFilmRollsSchema.safeParse({
      ids: [rollId, rollId],
      filmStockId: stockId,
      format: '135',
    });
    expect(result.success).toBe(false);
  });
});

describe('film roll loading actions', () => {
  it('rejects exposed frame counts outside the allowed range', () => {
    expect(
      filmRollActionSchema.safeParse({
        action: 'unload',
        expectedVersion: 1,
        unloadedDate: null,
        exposedFrames: 1000,
        shootingNotes: null,
      }).success
    ).toBe(false);
    expect(
      filmRollActionSchema.safeParse({
        action: 'unload',
        expectedVersion: 1,
        unloadedDate: null,
        exposedFrames: 10,
        shootingNotes: null,
      }).success
    ).toBe(true);
  });
});
