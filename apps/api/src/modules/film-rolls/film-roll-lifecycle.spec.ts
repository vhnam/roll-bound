import { describe, expect, it } from 'vitest';

import { planAction, type LifecycleFacts } from './film-roll-lifecycle';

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
