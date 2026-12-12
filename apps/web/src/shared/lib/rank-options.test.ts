import { describe, expect, it } from 'vitest';

import { rankOptions } from '#/shared/lib/rank-options';

const options = [
  { label: 'Canon FD' },
  { label: 'M', detail: 'Leica rangefinder bayonet' },
  { label: 'Nikon F', detail: 'Also fits the Canon adapter' },
  { label: 'Pentax K', detail: 'k mount' },
];

describe('rankOptions', () => {
  it('keeps every option for an empty query', () => {
    expect(rankOptions(options, '  ')).toEqual(options);
  });

  it('puts a name that starts with the text before one that has it, then a description', () => {
    const labels = (query: string) =>
      rankOptions(options, query).map((option) => option.label);
    expect(labels('ca')).toEqual(['Canon FD', 'M', 'Nikon F']);
    expect(labels('on')).toEqual(['Canon FD', 'Nikon F', 'M']);
  });

  it('ignores case and repeated spacing, and drops what does not match', () => {
    expect(rankOptions(options, 'NIKON   f')).toEqual([options[2]]);
    expect(rankOptions(options, 'zzz')).toEqual([]);
  });
});
