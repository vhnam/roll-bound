import { describe, expect, it } from 'vitest';

import {
  type CatalogFilters,
  type CatalogItem,
  catalogScopeRules,
  personalScopeRules,
} from './catalog-scope';

const item = (
  scope: CatalogItem['scope'],
  status: CatalogItem['status']
): CatalogItem => ({ scope, status });
const filters = (over: Partial<CatalogFilters> = {}): CatalogFilters => ({
  source: 'all',
  status: 'all',
  ...over,
});

describe('personalScopeRules', () => {
  const inScope = (row: CatalogItem, over = {}) =>
    personalScopeRules.isInScope(row, filters(over));

  it('shows active catalog and personal items, never archived catalog ones', () => {
    expect(inScope(item('public', 'active'))).toBe(true);
    expect(inScope(item('personal', 'active'))).toBe(true);
    expect(inScope(item('public', 'archived'))).toBe(false);
  });

  it('shows archived personal items only under Archived', () => {
    const archived = item('personal', 'archived');
    for (const source of ['all', 'catalog', 'mine'] as const)
      expect(inScope(archived, { source })).toBe(false);
    expect(inScope(archived, { source: 'archived' })).toBe(true);
  });

  it('keeps active and catalog items out of Archived', () => {
    const source = 'archived';
    expect(inScope(item('personal', 'active'), { source })).toBe(false);
    expect(inScope(item('public', 'active'), { source })).toBe(false);
    expect(inScope(item('public', 'archived'), { source })).toBe(false);
  });

  it('narrows by source', () => {
    expect(inScope(item('public', 'active'), { source: 'mine' })).toBe(false);
    expect(inScope(item('personal', 'active'), { source: 'catalog' })).toBe(
      false
    );
  });

  it('edits only personal items', () => {
    expect(personalScopeRules.canEdit(item('public', 'active'))).toBe(false);
    expect(personalScopeRules.canEdit(item('personal', 'active'))).toBe(true);
  });

  it('offers Restore only for archived personal items', () => {
    expect(personalScopeRules.canRestore(item('personal', 'archived'))).toBe(
      true
    );
    expect(personalScopeRules.canRestore(item('personal', 'active'))).toBe(
      false
    );
    expect(personalScopeRules.canRestore(item('public', 'archived'))).toBe(
      false
    );
    expect(catalogScopeRules.canRestore(item('public', 'archived'))).toBe(
      false
    );
  });

  it('picks a tab by source and keeps the other filters', () => {
    const picked = personalScopeRules.tabs.pick(
      { ...filters(), search: 'portra' },
      'mine'
    );
    expect(picked).toEqual({ source: 'mine', status: 'all', search: 'portra' });
  });
});

describe('catalogScopeRules', () => {
  it('lists catalog items of any status, narrowed by status', () => {
    expect(
      catalogScopeRules.isInScope(item('public', 'archived'), filters())
    ).toBe(true);
    expect(
      catalogScopeRules.isInScope(
        item('public', 'archived'),
        filters({ status: 'active' })
      )
    ).toBe(false);
    expect(
      catalogScopeRules.isInScope(item('personal', 'active'), filters())
    ).toBe(false);
  });

  it('edits only catalog items', () => {
    expect(catalogScopeRules.canEdit(item('personal', 'active'))).toBe(false);
    expect(catalogScopeRules.canEdit(item('public', 'active'))).toBe(true);
  });

  it('picks a tab by status', () => {
    expect(catalogScopeRules.tabs.pick(filters(), 'archived').status).toBe(
      'archived'
    );
  });
});
