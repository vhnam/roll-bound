import { describe, expect, it } from 'vitest';

import {
  planAction,
  planUpdate,
  type LifecycleFacts,
  type UpdateFacts,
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

  it('returns a discarded roll to stock', () => {
    expect(
      planAction(
        facts({ roll: { status: 'discarded', format: '135', notes: 'n' } }),
        { action: 'returnToStock', expectedVersion: 3 }
      )
    ).toEqual({ status: 'inStock', notes: 'n', closeSession: undefined });
  });
});

describe('planUpdate', () => {
  type Edit = Parameters<typeof planUpdate>[1];
  const record: NonNullable<Edit['loading']> = {
    cameraId: 'c',
    loadedDate: '2026-12-01',
    unloadedDate: null,
    exposedFrames: 12,
    shootingNotes: null,
  };
  const facts = (over: Partial<UpdateFacts> = {}): UpdateFacts => ({
    roll: { status: 'exposed' },
    open: null,
    saved: { id: 's', cameraId: 'c', open: false },
    ...over,
  });
  const edit = (
    loading?: Edit['loading'],
    format: Edit['format'] = '135'
  ): Edit => ({ format, loading });
  const refusal = (fields: Record<string, string>) =>
    expect.objectContaining({ response: expect.objectContaining({ fields }) });

  it('leaves the loading record alone when the edit does not name it', () => {
    expect(planUpdate(facts(), edit())).toEqual({});
  });

  it('returns the corrected values of the saved record', () => {
    expect(
      planUpdate(facts(), edit({ ...record, unloadedDate: '2026-12-10' }))
    ).toEqual({
      session: {
        id: 's',
        loadedDate: '2026-12-01',
        unloadedDate: '2026-12-10',
        exposedFrames: 12,
        shootingNotes: null,
      },
    });
  });

  it('keeps a loaded roll in a camera that takes its format', () => {
    const loaded = facts({
      roll: { status: 'loaded' },
      open: { camera: { format: '35mm' } },
    });
    expect(planUpdate(loaded, edit(undefined, '135'))).toEqual({});
    expect(() => planUpdate(loaded, edit(undefined, '120'))).toThrow(
      refusal({
        format: 'The loaded camera is not compatible with this format.',
      })
    );
    expect(() =>
      planUpdate({ ...loaded, open: { camera: undefined } }, edit())
    ).toThrow(
      refusal({
        format: 'The loaded camera is not compatible with this format.',
      })
    );
  });

  it('fails plainly when a loaded roll has no open session', () => {
    expect(() =>
      planUpdate(facts({ roll: { status: 'loaded' } }), edit())
    ).toThrow('Loaded roll has no open session.');
  });

  it('refuses to remove, move or add a loading record', () => {
    expect(() => planUpdate(facts(), edit(null))).toThrow(
      refusal({ loading: 'A saved loading record cannot be removed.' })
    );
    expect(() =>
      planUpdate(facts(), edit({ ...record, cameraId: 'other' }))
    ).toThrow(
      refusal({
        cameraId: 'The camera on a saved loading record cannot be changed.',
      })
    );
    expect(() => planUpdate(facts({ saved: null }), edit(record))).toThrow(
      refusal({ cameraId: 'A loading record cannot be added here yet.' })
    );
  });

  it('refuses an unloaded date on an open record and dates out of order', () => {
    const open = facts({ saved: { id: 's', cameraId: 'c', open: true } });
    expect(() =>
      planUpdate(open, edit({ ...record, unloadedDate: '2026-12-10' }))
    ).toThrow(
      refusal({
        unloadedDate: 'An open loading record cannot have an unloaded date.',
      })
    );
    expect(() =>
      planUpdate(facts(), edit({ ...record, unloadedDate: '2026-11-30' }))
    ).toThrow(
      refusal({ unloadedDate: 'Enter a date on or after the loaded date.' })
    );
  });
});
