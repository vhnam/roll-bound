import { describe, expect, it } from 'vitest';

import type { FilmRoll } from '@roll-bound/contracts';

import { rollsAtLab } from './lab-rolls';

const roll = (
  id: string,
  createdAt: string,
  developmentLabId: string | null,
  scanLabIds: string[] = []
) =>
  ({
    id,
    createdAt,
    developmentLabId,
    scans: scanLabIds.map((labId) => ({ labId })),
  }) as FilmRoll;

describe('rollsAtLab', () => {
  it('lists each roll once with the role of the lab, newest first', () => {
    const rolls = [
      roll('developed', '2026-01-01', 'here', ['there']),
      roll('elsewhere', '2026-01-02', 'there'),
      roll('scanned', '2026-01-03', null, ['here', 'here']),
      roll('both', '2026-01-04', 'here', ['here']),
    ];
    expect(
      rollsAtLab(rolls, 'here').map((entry) => [entry.roll.id, entry.role])
    ).toEqual([
      ['both', 'Developed and scanned'],
      ['scanned', 'Scanned'],
      ['developed', 'Developed'],
    ]);
  });
});
