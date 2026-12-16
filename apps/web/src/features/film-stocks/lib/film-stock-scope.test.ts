import { describe, expect, it } from 'vitest';

import type { FilmStock } from '@roll-bound/contracts';

import { catalogRules, personalRules } from './film-stock-scope';

const stock = (scope: FilmStock['scope']) =>
  ({ scope, status: 'active' }) as FilmStock;

describe('allowsOriginal', () => {
  it('offers any stock as an original in the personal list', () => {
    expect(personalRules.allowsOriginal(stock('public'))).toBe(true);
    expect(personalRules.allowsOriginal(stock('personal'))).toBe(true);
  });

  it('offers only catalog stocks as originals in the catalog', () => {
    expect(catalogRules.allowsOriginal(stock('public'))).toBe(true);
    expect(catalogRules.allowsOriginal(stock('personal'))).toBe(false);
  });
});
