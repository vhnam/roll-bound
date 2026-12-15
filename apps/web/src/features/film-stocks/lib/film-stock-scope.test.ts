import { describe, expect, it } from 'vitest';

import type { FilmStock } from '@roll-bound/contracts';

import { DEFAULT_FILM_STOCK_FILTERS } from './film-stock-inventory';
import { catalogRules, personalRules } from './film-stock-scope';

const stock = (scope: FilmStock['scope'], status: FilmStock['status']) =>
  ({ scope, status }) as FilmStock;
const filters = (over: Partial<typeof DEFAULT_FILM_STOCK_FILTERS>) => ({
  ...DEFAULT_FILM_STOCK_FILTERS,
  ...over,
});

describe('personalRules', () => {
  const inScope = (item: FilmStock, over = {}) =>
    personalRules.isInScope(item, filters(over));

  it('shows active catalog and personal stocks, never archived catalog ones', () => {
    expect(inScope(stock('public', 'active'))).toBe(true);
    expect(inScope(stock('personal', 'active'))).toBe(true);
    expect(inScope(stock('public', 'archived'))).toBe(false);
  });

  it('shows archived personal stocks only under Mine with the toggle on', () => {
    const archived = stock('personal', 'archived');
    expect(inScope(archived)).toBe(false);
    expect(inScope(archived, { source: 'mine' })).toBe(false);
    expect(inScope(archived, { source: 'mine', showArchived: true })).toBe(
      true
    );
    expect(inScope(archived, { source: 'all', showArchived: true })).toBe(
      false
    );
  });

  it('narrows by source', () => {
    expect(inScope(stock('public', 'active'), { source: 'mine' })).toBe(false);
    expect(inScope(stock('personal', 'active'), { source: 'catalog' })).toBe(
      false
    );
  });

  it('edits and offers only what it can', () => {
    expect(personalRules.canEdit(stock('public', 'active'))).toBe(false);
    expect(personalRules.allowsOriginal(stock('public', 'active'))).toBe(true);
    expect(personalRules.hasArchivedToggle(filters({ source: 'mine' }))).toBe(
      true
    );
    expect(personalRules.hasArchivedToggle(filters({}))).toBe(false);
  });

  it('picks a tab by source', () => {
    expect(personalRules.tabs.pick(filters({}), 'mine').source).toBe('mine');
  });
});

describe('catalogRules', () => {
  it('lists catalog stocks of any status, narrowed by status', () => {
    expect(
      catalogRules.isInScope(stock('public', 'archived'), filters({}))
    ).toBe(true);
    expect(
      catalogRules.isInScope(
        stock('public', 'archived'),
        filters({ status: 'active' })
      )
    ).toBe(false);
    expect(
      catalogRules.isInScope(stock('personal', 'active'), filters({}))
    ).toBe(false);
  });

  it('edits and offers only catalog stocks', () => {
    expect(catalogRules.canEdit(stock('personal', 'active'))).toBe(false);
    expect(catalogRules.allowsOriginal(stock('personal', 'active'))).toBe(
      false
    );
    expect(catalogRules.hasArchivedToggle(filters({ source: 'mine' }))).toBe(
      false
    );
  });

  it('picks a tab by status', () => {
    expect(catalogRules.tabs.pick(filters({}), 'archived').status).toBe(
      'archived'
    );
  });
});
