import { describe, expect, it } from 'vitest';

import { matchesSearch, type OwnedGear, shortIds } from './gear-inventory';

const gear = (fields: Partial<OwnedGear>): OwnedGear => ({
  id: '00000000-0000-4000-8000-000000000000',
  brand: 'Nikon',
  model: 'Nikkor 50mm f/1.8',
  nickname: null,
  serialNumber: null,
  ...fields,
});

describe('matchesSearch', () => {
  it('matches brand plus model, nickname or serial number, ignoring case and spaces', () => {
    const dads = gear({ nickname: "Dad's fifty", serialNumber: 'NO. 123-A' });
    expect(matchesSearch(dads, '  nikon   NIKKOR ')).toBe(true);
    expect(matchesSearch(dads, 'fifty')).toBe(true);
    expect(matchesSearch(dads, '123-a')).toBe(true);
    expect(matchesSearch(dads, 'canon')).toBe(false);
    expect(matchesSearch(dads, '')).toBe(true);
  });
});

describe('shortIds', () => {
  it('lengthens the ID end until copies differ, and skips unique items', () => {
    const first = gear({ id: 'aaaaaaaa-0000-4000-8000-00000001abcd' });
    const second = gear({ id: 'aaaaaaaa-0000-4000-8000-00000002abcd' });
    const unique = gear({
      id: 'aaaaaaaa-0000-4000-8000-00000003abcd',
      serialNumber: '0012345',
    });
    const ids = shortIds([first, second, unique]);
    expect(ids.get(first.id)).toBe('1abcd');
    expect(ids.get(second.id)).toBe('2abcd');
    expect(ids.has(unique.id)).toBe(false);
  });
});
