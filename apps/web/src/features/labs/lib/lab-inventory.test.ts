import { describe, expect, it } from 'vitest';

import { labFieldsSchema, labSchema, type Lab } from '@roll-bound/contracts';

import {
  DEFAULT_LAB_FILTERS,
  filterLabs,
  hasActiveFilters,
  labFilterOptions,
  readLabFilters,
  writeLabFilters,
} from './lab-inventory';

let next = 0;
const lab = (fields: Partial<Lab>): Lab =>
  labSchema.parse({
    ...labFieldsSchema.parse({ name: 'Lab' }),
    id: `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    scanners: [],
    scope: 'public',
    status: 'active',
    version: 1,
    ...fields,
  });

const riverside = lab({
  name: 'Riverside Film Lab',
  city: 'Valencia',
  country: 'ES',
  developmentProcesses: ['C-41', 'E-6'],
  scanning: 'yes',
});
const notRecorded = lab({ name: 'Mystery Lab', city: 'Valencia' });
const noScans = lab({
  name: 'Darkroom Valencia',
  developmentProcesses: ['E-6'],
  scanning: 'no',
});
const berlin = lab({
  name: 'Berlin Lab',
  city: 'Berlin',
  country: 'DE',
  developmentProcesses: ['E-6'],
  scanning: 'yes',
  scope: 'personal',
});

const names = (labs: Lab[]) => labs.map((item) => item.name);

describe('lab list', () => {
  const all = [riverside, notRecorded, noScans, berlin];

  it('searches the name, city and country name', () => {
    const search = (text: string) =>
      names(filterLabs(all, { ...DEFAULT_LAB_FILTERS, search: text }));
    expect(search(' valencia ')).toEqual([
      'Darkroom Valencia',
      'Mystery Lab',
      'Riverside Film Lab',
    ]);
    expect(search('germany')).toEqual(['Berlin Lab']);
  });

  it('matches a service filter only where the value is confirmed (LB3)', () => {
    const filters = { ...DEFAULT_LAB_FILTERS, search: 'valencia' };
    expect(names(filterLabs(all, { ...filters, process: 'E-6' }))).toEqual([
      'Darkroom Valencia',
      'Riverside Film Lab',
    ]);
    expect(
      names(filterLabs(all, { ...filters, process: 'E-6', scanning: 'yes' }))
    ).toEqual(['Riverside Film Lab']);
    // Not recorded is not "no".
    expect(names(filterLabs(all, { ...filters, scanning: 'no' }))).toEqual([
      'Darkroom Valencia',
    ]);
  });

  it('sorts by city with labs without a city last, either way', () => {
    const byCity = (direction: 'asc' | 'desc') =>
      names(
        filterLabs(all, { ...DEFAULT_LAB_FILTERS, sort: 'city', direction })
      );
    expect(byCity('asc')).toEqual([
      'Berlin Lab',
      'Mystery Lab',
      'Riverside Film Lab',
      'Darkroom Valencia',
    ]);
    expect(byCity('desc')).toEqual([
      'Mystery Lab',
      'Riverside Film Lab',
      'Berlin Lab',
      'Darkroom Valencia',
    ]);
  });

  it('offers only the values some lab has confirmed, worded as confirmed', () => {
    const options = labFilterOptions([riverside, notRecorded]);
    expect(options.find(({ key }) => key === 'process')?.options).toEqual([
      { value: 'all', label: 'Development: All' },
      { value: 'C-41', label: 'Confirmed: C-41' },
      { value: 'E-6', label: 'Confirmed: E-6' },
    ]);
    expect(options.find(({ key }) => key === 'country')?.options).toEqual([
      { value: 'all', label: 'Country: All' },
      { value: 'ES', label: 'Country: Spain' },
    ]);
    expect(options.find(({ key }) => key === 'format')).toBeUndefined();
  });

  it('shows only starred labs under Favorites only, and counts it as a filter', () => {
    const starred = [{ ...berlin, favorite: true }, riverside, notRecorded];
    const filters = { ...DEFAULT_LAB_FILTERS, favoritesOnly: true };
    expect(names(filterLabs(starred, filters))).toEqual(['Berlin Lab']);
    expect(hasActiveFilters(filters)).toBe(true);
  });

  it('keeps a lab just unstarred under Favorites only', () => {
    const filters = { ...DEFAULT_LAB_FILTERS, favoritesOnly: true };
    const kept = new Set([riverside.id]);
    expect(
      names(filterLabs([berlin, riverside], filters, undefined, kept))
    ).toEqual(['Riverside Film Lab']);
  });

  it('sorts favorites first, then by name either way', () => {
    const starred = [
      riverside,
      { ...noScans, favorite: true },
      notRecorded,
      { ...berlin, favorite: true },
    ];
    const sorted = (direction: 'asc' | 'desc') =>
      names(
        filterLabs(starred, {
          ...DEFAULT_LAB_FILTERS,
          sort: 'favorites',
          direction,
        })
      );
    expect(sorted('asc')).toEqual([
      'Berlin Lab',
      'Darkroom Valencia',
      'Mystery Lab',
      'Riverside Film Lab',
    ]);
    expect(sorted('desc')).toEqual([
      'Darkroom Valencia',
      'Berlin Lab',
      'Riverside Film Lab',
      'Mystery Lab',
    ]);
  });

  it('keeps the list state in the query string', () => {
    const filters = {
      ...DEFAULT_LAB_FILTERS,
      source: 'mine' as const,
      search: 'valencia',
      country: 'ES',
      process: 'E-6',
      scanning: 'yes',
      operatingStatus: 'open',
      favoritesOnly: true,
      sort: 'favorites' as const,
      direction: 'desc' as const,
    };
    expect(
      readLabFilters(new URLSearchParams(writeLabFilters(filters)))
    ).toEqual(filters);
    expect(writeLabFilters(DEFAULT_LAB_FILTERS)).toBe('');
  });
});
