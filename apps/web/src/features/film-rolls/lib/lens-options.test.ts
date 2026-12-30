import { describe, expect, it } from 'vitest';

import type { Camera, Lens } from '@roll-bound/contracts';

import { lensOptions } from './lens-options';

const camera = (mountId: string | null) => ({ mountId }) as Camera;
const lens = (id: string, mountId: string | null, favorite = false) =>
  ({
    id,
    mountId,
    favorite,
    ownership: 'owned',
    brand: id,
    model: '50',
    nickname: null,
  }) as Lens;
const text = { sameMount: (name: string) => `${name} (same mount)` };
const ids = (result: ReturnType<typeof lensOptions>) =>
  result.options.map((option) => option.value);

describe('lensOptions', () => {
  const lenses = [
    lens('other', 'nikonF', true),
    lens('unknown', null),
    lens('plain', 'leicaM'),
    lens('favorite', 'leicaM', true),
    { ...lens('gone', 'leicaM'), ownership: 'previouslyOwned' } as Lens,
  ];

  it('lists owned lenses of the same mount, favorites first', () => {
    const result = lensOptions(lenses, camera('leicaM'), false, text);
    expect(ids(result)).toEqual(['favorite', 'plain']);
    expect(result).toMatchObject({ matches: 2, others: 2 });
  });

  it('words the note of a same-mount lens', () => {
    const result = lensOptions(lenses, camera('leicaM'), false, text);
    expect(result.options[0]?.label).toBe('favorite 50 (same mount)');
  });

  it('ranks the same mount ahead of other lenses shown on request', () => {
    expect(ids(lensOptions(lenses, camera('leicaM'), true, text))).toEqual([
      'favorite',
      'plain',
      'other',
      'unknown',
    ]);
  });

  it('keeps the chosen lens listed when other mounts are hidden', () => {
    const result = lensOptions(lenses, camera('leicaM'), false, text, [
      'other',
    ]);
    expect(ids(result)).toEqual(['favorite', 'plain', 'other']);
  });

  it('matches nothing for Unknown mount, and lists every owned lens', () => {
    const result = lensOptions(lenses, camera(null), false, text);
    expect(result.matches).toBe(0);
    expect(ids(result)).toHaveLength(4);
  });
});
