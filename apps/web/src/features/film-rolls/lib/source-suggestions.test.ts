import { describe, expect, it } from 'vitest';

import { sourceSuggestions } from './source-suggestions';

const rolls = ['Gift', 'B&H Photo', ' b&h photo ', null, ''].map((source) => ({
  source,
}));

describe('sourceSuggestions', () => {
  it('lists each source once, most used first', () => {
    expect(sourceSuggestions(rolls, '')).toEqual(['B&H Photo', 'Gift']);
  });

  it('matches the typed text in any case', () => {
    expect(sourceSuggestions(rolls, 'PHO')).toEqual(['B&H Photo']);
  });

  it('offers nothing once the source is typed in full', () => {
    expect(sourceSuggestions(rolls, 'gift')).toEqual([]);
  });
});
