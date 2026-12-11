import { describe, expect, it } from 'vitest';

import { rememberListQuery, withListQuery } from './list-query';

describe('list query', () => {
  it('adds the last query of a list, and forgets it when the list has none', () => {
    expect(withListQuery('/gear/cameras')).toBe('/gear/cameras');
    rememberListQuery('/gear/cameras', 'ownership=all');
    expect(withListQuery('/gear/cameras')).toBe('/gear/cameras?ownership=all');
    expect(withListQuery('/gear/lenses')).toBe('/gear/lenses');
    rememberListQuery('/gear/cameras', '');
    expect(withListQuery('/gear/cameras')).toBe('/gear/cameras');
  });
});
