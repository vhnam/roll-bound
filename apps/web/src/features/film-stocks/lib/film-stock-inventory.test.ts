import { describe, expect, it } from 'vitest';

import { filmStockSchema } from '@roll-bound/contracts';

import {
  DEFAULT_FILM_STOCK_FILTERS,
  filterFilmStocks,
  readFilmStockFilters,
  writeFilmStockFilters,
} from './film-stock-inventory';
import { catalogRules } from './film-stock-scope';

const publicStock = filmStockSchema.parse({
  brand: 'Kodak',
  name: 'Gold 200',
  manufacturer: null,
  originalStockId: null,
  filmType: 'colorNegative',
  boxIso: {
    min: 200,
    max: 200,
    label: '200',
  },
  formats: ['135'],
  processRecommendations: [{ process: 'C-41', recommendedShootingIso: null }],
  colorBalance: 'daylight',
  productionStatus: 'inProduction',
  description: null,
  productWebsite: null,
  id: '14b37c44-ef83-4989-b6b1-ab8a3bd0d665',
  scope: 'public',
  status: 'active',
  version: 1,
});

const personalStock = filmStockSchema.parse({
  ...publicStock,
  id: '24b37c44-ef83-4989-b6b1-ab8a3bd0d665',
  brand: 'Lomography',
  name: 'LomoChrome',
  manufacturer: 'Lomography',
  boxIso: { min: 100, max: 400, label: '100-400' },
  scope: 'personal',
});

const archivedStock = filmStockSchema.parse({
  ...personalStock,
  id: '34b37c44-ef83-4989-b6b1-ab8a3bd0d665',
  name: 'Archived',
  status: 'archived',
});

describe('film stock inventory', () => {
  it('combines filters and scopes archived stocks to Mine when enabled', () => {
    expect(
      filterFilmStocks([publicStock, personalStock, archivedStock], {
        ...DEFAULT_FILM_STOCK_FILTERS,
        search: '  lomoChrome ',
        source: 'mine',
        filmType: 'colorNegative',
        format: '135',
        boxIso: '100-400',
        process: 'C-41',
      })
    ).toEqual([personalStock]);
    expect(
      filterFilmStocks([publicStock, personalStock, archivedStock], {
        ...DEFAULT_FILM_STOCK_FILTERS,
        source: 'mine',
        showArchived: true,
      })
    ).toContain(archivedStock);
    expect(
      filterFilmStocks([publicStock, personalStock, archivedStock], {
        ...DEFAULT_FILM_STOCK_FILTERS,
        source: 'all',
        showArchived: true,
      })
    ).not.toContain(archivedStock);
  });

  it('keeps list state in the query string and reads it back', () => {
    const filters = {
      ...DEFAULT_FILM_STOCK_FILTERS,
      source: 'mine' as const,
      search: 'Lomo',
      format: '120',
      boxIso: '100-400',
      showArchived: true,
      sort: 'boxIso' as const,
      direction: 'desc' as const,
    };
    const encoded = writeFilmStockFilters(filters);
    expect(readFilmStockFilters(new URLSearchParams(encoded))).toEqual(filters);
    expect(
      readFilmStockFilters(new URLSearchParams('source=bad&sort=bad'))
    ).toEqual(DEFAULT_FILM_STOCK_FILTERS);
  });

  it('filters the admin catalog by status without including personal stocks', () => {
    const archivedPublic = {
      ...publicStock,
      id: '44b37c44-ef83-4989-b6b1-ab8a3bd0d665',
      status: 'archived' as const,
    };
    const stocks = [publicStock, personalStock, archivedPublic, archivedStock];
    expect(
      filterFilmStocks(stocks, DEFAULT_FILM_STOCK_FILTERS, catalogRules)
    ).toEqual([publicStock, archivedPublic]);
    expect(
      filterFilmStocks(
        stocks,
        {
          ...DEFAULT_FILM_STOCK_FILTERS,
          status: 'archived',
          search: '  KODAK  ',
          format: 'still:135',
          process: 'C-41',
          boxIso: '200',
        },
        catalogRules
      )
    ).toEqual([archivedPublic]);
    expect(
      filterFilmStocks(
        stocks,
        { ...DEFAULT_FILM_STOCK_FILTERS, status: 'active' },
        catalogRules
      )
    ).toEqual([publicStock]);
    expect(
      filterFilmStocks(stocks, {
        ...DEFAULT_FILM_STOCK_FILTERS,
        status: 'archived',
      })
    ).not.toContain(archivedPublic);
  });

  it('preserves catalog status and sorting in the URL', () => {
    const filters = {
      ...DEFAULT_FILM_STOCK_FILTERS,
      status: 'archived' as const,
      search: 'Kodak',
      sort: 'productionStatus' as const,
      direction: 'desc' as const,
    };
    expect(
      readFilmStockFilters(new URLSearchParams(writeFilmStockFilters(filters)))
    ).toEqual(filters);
    expect(
      readFilmStockFilters(new URLSearchParams('status=invalid')).status
    ).toBe('all');
  });
});
