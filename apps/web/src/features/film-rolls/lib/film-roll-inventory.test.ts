import { describe, expect, it } from 'vitest';

import type { FilmRoll } from '@roll-bound/contracts';

import {
  groupExpiringSoon,
  queryRolls,
  readRollFilters,
} from './film-roll-inventory';

const today = new Date(2026, 11, 16);

function roll(over: Partial<FilmRoll> & { name?: string }): FilmRoll {
  const { name = 'Portra', ...rest } = over;
  return {
    id: crypto.randomUUID(),
    shortId: 'ABC123',
    filmStockId: 'stock-1',
    format: '135',
    status: 'inStock',
    scans: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    expiryYear: null,
    expiryMonth: null,
    stock: {
      brand: 'Kodak',
      name,
      manufacturer: null,
      filmType: 'colorNegative',
    },
    ...rest,
  } as FilmRoll;
}

const read = (query = '') => readRollFilters(new URLSearchParams(query));
const titles = (rolls: FilmRoll[], query = '') =>
  queryRolls(rolls, read(query), today).rows.map((item) => item.shortId);

describe('readRollFilters', () => {
  it('defaults to the available rolls, newest first', () => {
    expect(read()).toEqual({
      search: '',
      digitized: 'all',
      status: 'inStock',
      stockId: 'all',
      view: 'roll',
      expiry: 'all',
      before: '',
      format: 'all',
      type: 'all',
      sort: 'added',
      direction: 'desc',
    });
  });

  it('reads known values and ignores unknown ones', () => {
    const filters = read('status=loaded&format=120&type=nope&expiry=expired');
    expect(filters).toMatchObject({
      status: 'loaded',
      format: '120',
      type: 'all',
      expiry: 'expired',
    });
    expect(read('status=nope').status).toBe('inStock');
  });
});

describe('queryRolls', () => {
  it('filters by status and searches the id, brand, name and manufacturer', () => {
    const rolls = [
      roll({ shortId: 'A1' }),
      roll({ shortId: 'B2', status: 'loaded' }),
      roll({ shortId: 'C3', name: 'Gold' }),
    ];
    expect(titles(rolls)).toEqual(['A1', 'C3']);
    expect(titles(rolls, 'status=all')).toHaveLength(3);
    expect(titles(rolls, 'search= gold ')).toEqual(['C3']);
  });

  it('sorts by expiry with rolls that have none last in either direction', () => {
    const rolls = [
      roll({ shortId: 'none' }),
      roll({ shortId: 'late', expiryYear: 2030, expiryMonth: 5 }),
      roll({ shortId: 'early', expiryYear: 2027, expiryMonth: 1 }),
    ];
    expect(titles(rolls, 'sort=expiry&direction=asc')).toEqual([
      'early',
      'late',
      'none',
    ]);
    expect(titles(rolls, 'sort=expiry')).toEqual(['late', 'early', 'none']);
  });

  it('keeps a roll with an expiry year but no month out of "before" in the same year', () => {
    const rolls = [
      roll({ shortId: 'earlier', expiryYear: 2026, expiryMonth: 3 }),
      roll({ shortId: 'yearOnly', expiryYear: 2026 }),
      roll({ shortId: 'prevYear', expiryYear: 2025 }),
      roll({ shortId: 'after', expiryYear: 2026, expiryMonth: 9 }),
    ];
    expect(titles(rolls, 'before=2026-06').sort()).toEqual([
      'earlier',
      'prevYear',
    ]);
  });

  it('counts statuses and builds the option lists', () => {
    const result = queryRolls(
      [
        roll({
          filmStockId: 'b',
          name: 'Zeta',
          expiryYear: 2026,
          expiryMonth: 12,
        }),
        roll({
          filmStockId: 'a',
          name: 'Alpha',
          format: '120',
          status: 'loaded',
        }),
      ],
      read(),
      today
    );
    expect(result.statusCounts).toEqual({ all: 2, inStock: 1, loaded: 1 });
    expect(result.options.formats).toEqual(['120', '135']);
    expect(result.options.stocks.map(([id]) => id)).toEqual(['a', 'b']);
    // The month after the last expiry, so every roll can be included.
    expect(result.options.expiryMonths).toEqual(['2026-12', '2027-01']);
  });

  it('counts the filters apart from the search', () => {
    const none = queryRolls([], read(), today);
    expect(none).toMatchObject({ activeCount: 0, isFiltered: false });
    expect(queryRolls([], read('search=x'), today)).toMatchObject({
      activeCount: 0,
      isFiltered: true,
    });
    expect(
      queryRolls([], read('format=120&before=2027-01'), today)
    ).toMatchObject({ activeCount: 2, isFiltered: true });
  });
});

describe('sorting by status date', () => {
  it('uses the latest recorded date, with undated rolls last', () => {
    const rolls = [
      roll({ shortId: 'none' }),
      roll({ shortId: 'received', receivedDate: '2026-03-01' }),
      roll({
        shortId: 'developed',
        receivedDate: '2026-01-01',
        developedDate: '2026-06-01',
      }),
    ];
    expect(titles(rolls, 'sort=statusDate')).toEqual([
      'developed',
      'received',
      'none',
    ]);
    expect(titles(rolls, 'sort=statusDate&direction=asc')).toEqual([
      'received',
      'developed',
      'none',
    ]);
  });
});

describe('searching a roll’s history', () => {
  it('matches the negative code, any lab it names and the camera', () => {
    const rolls = [
      roll({
        shortId: 'full',
        negativeCode: 'NEG-42',
        developmentLabName: 'Dev House',
        scans: [{ labName: 'Scan Shop' }] as FilmRoll['scans'],
        loading: { cameraTitle: 'Canon AE-1' } as FilmRoll['loading'],
      }),
      roll({ shortId: 'bare' }),
    ];
    for (const term of ['neg-42', 'dev house', 'scan shop', 'ae-1'])
      expect(titles(rolls, `search=${term}`)).toEqual(['full']);
  });
});

describe('groupExpiringSoon', () => {
  const soon = { expiryYear: 2027, expiryMonth: 2 };

  it('groups only the available rolls that expire soon, by stock and format', () => {
    const groups = groupExpiringSoon(
      [
        roll(soon),
        roll({ ...soon, expiryMonth: 1 }),
        roll({ ...soon, format: '120' }),
        roll({ expiryYear: 2026, expiryMonth: 11 }),
        roll({ expiryYear: 2027, expiryMonth: 3 }),
        roll({ expiryYear: 2027 }),
        roll({}),
        roll({ ...soon, status: 'loaded' }),
      ],
      today
    );
    expect(
      groups.map(({ roll: first, count, earliest }) => [
        first.format,
        count,
        earliest?.expiryMonth,
      ])
    ).toEqual([
      ['120', 1, 2],
      ['135', 2, 1],
    ]);
  });
});
