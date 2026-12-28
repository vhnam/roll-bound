import { describe, expect, it } from 'vitest';

import {
  planAction,
  planRecord,
  type LifecycleFacts,
  type RecordFacts,
} from './film-roll-lifecycle';

const facts = (over: Partial<LifecycleFacts> = {}): LifecycleFacts => ({
  roll: { status: 'inStock', format: '135', notes: null },
  session: null,
  today: '2026-12-16',
  ...over,
});
const load = {
  action: 'load' as const,
  sessionId: 'a',
  expectedVersion: 1,
  cameraId: 'c',
  loadedDate: null,
  shootingIso: 400,
};
const camera = { format: '35mm', ownership: 'owned', inUse: false };

describe('planAction', () => {
  it('loads an in-stock roll into an owned, compatible camera', () => {
    expect(planAction(facts({ camera }), load)).toEqual({
      status: 'loaded',
      shootingIso: 400,
    });
  });

  it.each([
    ['not owned', { ...camera, ownership: 'sold' }],
    ['incompatible', { ...camera, format: '120' }],
  ])('refuses a camera that is %s', (_name, bad) => {
    expect(() => planAction(facts({ camera: bad }), load)).toThrow(
      expect.objectContaining({
        response: expect.objectContaining({
          fields: { cameraId: 'Choose an owned compatible camera.' },
        }),
      })
    );
  });

  it('refuses a camera that already has a roll', () => {
    expect(() =>
      planAction(facts({ camera: { ...camera, inUse: true } }), load)
    ).toThrow(/already has a roll/);
  });

  it('refuses an action the status does not allow', () => {
    expect(() =>
      planAction(
        facts({
          roll: { status: 'discarded', format: '135', notes: null },
          camera,
        }),
        load
      )
    ).toThrow(/not available/);
  });

  it('unloads a loaded roll and closes its session', () => {
    const input = {
      action: 'unload' as const,
      expectedVersion: 2,
      unloadedDate: '2026-12-10',
      exposedFrames: 24,
      shootingNotes: null,
    };
    const loaded = facts({
      roll: { status: 'loaded', format: '135', notes: null },
      session: { loadedDate: '2026-12-01' },
    });
    expect(planAction(loaded, input)).toEqual({
      status: 'exposed',
      closeSession: {
        unloadedDate: '2026-12-10',
        exposedFrames: 24,
        shootingNotes: null,
      },
    });
    expect(() =>
      planAction(loaded, { ...input, unloadedDate: '2026-11-30' })
    ).toThrow();
  });

  it('discards a loaded roll, closes its session today and appends the reason', () => {
    const plan = planAction(
      facts({
        roll: { status: 'loaded', format: '135', notes: 'Old' },
        session: { loadedDate: null },
      }),
      { action: 'discard', expectedVersion: 2, reason: 'Light leak' }
    );
    expect(plan).toEqual({
      status: 'discarded',
      notes: 'Old\n\nLight leak',
      closeSession: { unloadedDate: '2026-12-16' },
    });
  });

  it('refuses a reason that pushes the notes past the limit', () => {
    expect(() =>
      planAction(
        facts({
          roll: { status: 'inStock', format: '135', notes: 'x'.repeat(1999) },
        }),
        { action: 'discard', expectedVersion: 1, reason: 'too long' }
      )
    ).toThrow();
  });

  it('changes the lens only while loaded', () => {
    const change = {
      action: 'changeLenses' as const,
      expectedVersion: 1,
      lensIds: [],
    };
    expect(
      planAction(
        facts({
          roll: { status: 'loaded', format: '135', notes: null },
          session: { loadedDate: null },
        }),
        change
      )
    ).toEqual({ status: 'loaded' });
    expect(() => planAction(facts(), change)).toThrow(/not available/);
  });

  it('returns a discarded roll to stock', () => {
    expect(
      planAction(
        facts({ roll: { status: 'discarded', format: '135', notes: 'n' } }),
        { action: 'returnToStock', expectedVersion: 3 }
      )
    ).toEqual({ status: 'inStock', notes: 'n', closeSession: undefined });
  });
});

describe('planRecord', () => {
  type Edit = Parameters<typeof planRecord>[1];
  const record: NonNullable<Edit['loading']> = {
    cameraId: 'c',
    loadedDate: '2026-12-01',
    unloadedDate: null,
    exposedFrames: 12,
    shootingNotes: null,
  };
  const saved = { ...record, open: false };
  const open = { ...record, open: true };
  const facts = (over: Partial<RecordFacts> = {}): RecordFacts => ({
    saved,
    camera,
    today: '2026-12-16',
    ...over,
  });
  const edit = (
    status: Edit['status'],
    loading?: Edit['loading'],
    format: Edit['format'] = '135'
  ): Edit => ({ status, format, loading });
  const refusal = (fields: Record<string, string>) =>
    expect.objectContaining({ response: expect.objectContaining({ fields }) });

  it('leaves the loading record alone when nothing about it changes', () => {
    expect(planRecord(facts(), edit('exposed'))).toEqual({});
    expect(planRecord(facts({ saved: open }), edit('loaded'))).toEqual({});
    expect(planRecord(facts({ saved: null }), edit('developed'))).toEqual({});
  });

  it('records a past loading on a camera no longer owned', () => {
    expect(
      planRecord(
        facts({ saved: null, camera: { ...camera, ownership: 'sold' } }),
        edit('developed', record)
      ).session
    ).toMatchObject({ open: false, unloadedDate: null });
  });

  it('opens a session for a roll set to loaded', () => {
    expect(
      planRecord(facts({ saved: null }), edit('loaded', record)).session
    ).toMatchObject({ open: true, unloadedDate: null });
    // Reopening the saved record clears its unloaded date.
    expect(
      planRecord(
        facts({ saved: { ...saved, unloadedDate: '2026-12-10' } }),
        edit('loaded')
      ).session
    ).toMatchObject({ open: true, unloadedDate: null });
  });

  it('closes the open session with the given day, or today', () => {
    const leaving = facts({ saved: open });
    expect(planRecord(leaving, edit('exposed')).session?.unloadedDate).toBe(
      '2026-12-16'
    );
    expect(
      planRecord(
        leaving,
        edit('inStock', { ...record, unloadedDate: '2026-12-10' })
      ).session
    ).toMatchObject({ open: false, unloadedDate: '2026-12-10' });
  });

  it('refuses a camera that cannot hold the roll now', () => {
    for (const bad of [
      undefined,
      { ...camera, ownership: 'sold' },
      { ...camera, format: '120' },
    ])
      expect(() =>
        planRecord(facts({ saved: null, camera: bad }), edit('loaded', record))
      ).toThrow(refusal({ cameraId: 'Choose an owned compatible camera.' }));
    expect(() =>
      planRecord(
        facts({ saved: null, camera: { ...camera, inUse: true } }),
        edit('loaded', record)
      )
    ).toThrow(/already has a roll/);
    expect(() =>
      planRecord(facts({ saved: open }), edit('loaded', undefined, '120'))
    ).toThrow(
      refusal({
        format: 'The loaded camera is not compatible with this format.',
      })
    );
  });

  it('refuses to remove or move a saved record, or add one in stock', () => {
    expect(() => planRecord(facts(), edit('exposed', null))).toThrow(
      refusal({ loading: 'A saved loading record cannot be removed.' })
    );
    expect(() =>
      planRecord(facts(), edit('exposed', { ...record, cameraId: 'other' }))
    ).toThrow(
      refusal({
        cameraId: 'The camera on a saved loading record cannot be changed.',
      })
    );
    expect(() =>
      planRecord(facts({ saved: null }), edit('inStock', record))
    ).toThrow(
      refusal({ loading: 'A roll in stock has no loading record to add.' })
    );
    expect(() => planRecord(facts({ saved: null }), edit('loaded'))).toThrow(
      refusal({ cameraId: 'Choose the camera this roll is loaded in.' })
    );
  });

  it('refuses an unloaded date on an open record and dates out of order', () => {
    expect(() =>
      planRecord(
        facts({ saved: open }),
        edit('loaded', { ...record, unloadedDate: '2026-12-10' })
      )
    ).toThrow(
      refusal({
        unloadedDate: 'An open loading record cannot have an unloaded date.',
      })
    );
    expect(() =>
      planRecord(
        facts(),
        edit('exposed', { ...record, unloadedDate: '2026-11-30' })
      )
    ).toThrow(
      refusal({ unloadedDate: 'Enter a date on or after the loaded date.' })
    );
  });
});
