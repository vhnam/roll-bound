import { describe, expect, it } from 'vitest';

import {
  filmRollActionSchema,
  FILM_ROLL_ACTIONS_BY_STATUS,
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

describe('discard actions', () => {
  it('allows discarding every non-discarded status and returning only discarded rolls', () => {
    for (const [status, actions] of Object.entries(
      FILM_ROLL_ACTIONS_BY_STATUS
    )) {
      expect((actions as readonly string[]).includes('discard')).toBe(
        status !== 'discarded'
      );
      expect((actions as readonly string[]).includes('returnToStock')).toBe(
        status === 'discarded'
      );
    }
  });

  it('requires a reason and accepts return to stock', () => {
    expect(
      filmRollActionSchema.safeParse({
        action: 'discard',
        expectedVersion: 1,
        reason: 'Fogged',
      }).success
    ).toBe(true);
    expect(
      filmRollActionSchema.safeParse({
        action: 'discard',
        expectedVersion: 1,
        reason: 'Fogged',
        unloadedDate: '2020-01-02',
      }).success
    ).toBe(true);
    expect(
      filmRollActionSchema.safeParse({
        action: 'discard',
        expectedVersion: 1,
        reason: '',
      }).success
    ).toBe(false);
    expect(
      filmRollActionSchema.safeParse({
        action: 'returnToStock',
        expectedVersion: 1,
      }).success
    ).toBe(true);
  });
});

describe('development actions', () => {
  it('accepts marking an exposed roll developed without a provider', () => {
    expect(
      filmRollActionSchema.safeParse({
        action: 'markDeveloped',
        expectedVersion: 1,
        developmentLabId: null,
        selfDeveloped: false,
        submissionDate: null,
        process: null,
        pushPull: 0,
        negativeCode: null,
        processingNotes: null,
        developedDate: null,
        processingCost: null,
      }).success
    ).toBe(true);
  });
  it('rejects invalid push/pull and conflicting development providers', () => {
    const input = {
      action: 'markDeveloped',
      expectedVersion: 1,
      developmentLabId: null,
      selfDeveloped: false,
      submissionDate: '2020-01-02',
      process: null,
      pushPull: 0,
      negativeCode: null,
      processingNotes: null,
      developedDate: '2020-01-03',
      processingCost: null,
    };
    expect(
      filmRollActionSchema.safeParse({ ...input, pushPull: 4 }).success
    ).toBe(false);
    expect(
      filmRollActionSchema.safeParse({ ...input, developedDate: '2020-01-01' })
        .success
    ).toBe(false);
    expect(
      filmRollActionSchema.safeParse({
        ...input,
        selfDeveloped: true,
        developmentLabId: stockId,
      }).success
    ).toBe(false);
  });
});

describe('scan actions', () => {
  const scan = {
    id: rollId,
    method: 'camera',
    labId: null,
    selfScanned: true,
    scannerId: stockId,
    scanDate: null,
    cost: null,
    notes: null,
  };

  it('rejects a scanner model for a camera scan', () => {
    expect(
      filmRollActionSchema.safeParse({
        action: 'addScan',
        expectedVersion: 1,
        scan,
      }).success
    ).toBe(false);
  });

  it('accepts an unknown scanner for a scanner scan', () => {
    expect(
      filmRollActionSchema.safeParse({
        action: 'addScan',
        expectedVersion: 1,
        scan: { ...scan, method: 'scanner', scannerId: null },
      }).success
    ).toBe(true);
  });
});
