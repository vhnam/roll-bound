import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { filmStockSchema } from '@roll-bound/contracts';

import type { FilmStock } from '#/features/film-stocks/queries';

import { createLabels } from '#/shared/hooks/use-labels';

import en from '#/i18n/messages/en.json';

import {
  DEFAULT_FILM_STOCK_FILTERS,
  filmStockFilterOptions,
  filterFilmStocks,
  hasActiveFilters,
  readFilmStockFilters,
  writeFilmStockFilters,
  groupByBrand,
} from './film-stock-inventory';
import { catalogRules } from './film-stock-scope';

const translate = createTranslator({
  locale: 'en',
  messages: en,
  namespace: 'filmStocks',
});
const labels = createLabels(
  createTranslator({ locale: 'en', messages: en, namespace: 'labels' })
);
const filterOptions = (stocks: (typeof publicStock)[]) =>
  filmStockFilterOptions(stocks, labels, translate);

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
  it('combines filters, and lists archived stocks only under Archived', () => {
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
        source: 'archived',
      })
    ).toEqual([archivedStock]);
  });

  it('keeps list state in the query string and reads it back', () => {
    const filters = {
      ...DEFAULT_FILM_STOCK_FILTERS,
      source: 'mine' as const,
      search: 'Lomo',
      format: '120',
      boxIso: '100-400',
      sort: 'boxIso' as const,
      direction: 'desc' as const,
    };
    const encoded = writeFilmStockFilters(filters);
    expect(readFilmStockFilters(new URLSearchParams(encoded))).toEqual(filters);
    expect(
      readFilmStockFilters(new URLSearchParams('source=bad&sort=bad'))
    ).toEqual(DEFAULT_FILM_STOCK_FILTERS);
    expect(
      readFilmStockFilters(new URLSearchParams('source=archived')).source
    ).toBe('archived');
    // A link saved while "Show archived" existed.
    expect(
      readFilmStockFilters(new URLSearchParams('source=mine&archived=true'))
    ).toEqual({ ...DEFAULT_FILM_STOCK_FILTERS, source: 'mine' });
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

  it('offers a filter only when stocks differ in that field', () => {
    const keys = (stocks: (typeof publicStock)[]) =>
      filterOptions(stocks).map(({ key }) => key);
    expect(keys([publicStock])).toEqual([]);
    expect(keys([publicStock, personalStock])).toEqual(['boxIso']);
    const blackAndWhite = {
      ...personalStock,
      filmType: 'blackAndWhiteNegative' as const,
      processRecommendations: [
        { process: 'blackAndWhite' as const, recommendedShootingIso: null },
      ],
      formats: ['120' as const],
    };
    expect(keys([publicStock, blackAndWhite])).toEqual([
      'filmType',
      'format',
      'boxIso',
      'process',
    ]);
  });

  it('starts each filter with All and labels the options', () => {
    const [spec] = filterOptions([publicStock, personalStock]);
    expect(spec).toEqual({
      key: 'boxIso',
      label: 'Filter by Box ISO',
      searchLabel: 'Search Box ISO',
      options: [
        { value: 'all', label: 'ISO: All' },
        { value: '100-400', label: 'ISO: 100-400' },
        { value: '200', label: 'ISO: 200' },
      ],
    });
  });

  it('counts the search and filters, not the tabs or sorting', () => {
    expect(hasActiveFilters(DEFAULT_FILM_STOCK_FILTERS)).toBe(false);
    expect(
      hasActiveFilters({
        ...DEFAULT_FILM_STOCK_FILTERS,
        status: 'archived',
        source: 'archived',
        sort: 'boxIso',
      })
    ).toBe(false);
    expect(
      hasActiveFilters({ ...DEFAULT_FILM_STOCK_FILTERS, process: 'C-41' })
    ).toBe(true);
  });
});

describe('groupByBrand', () => {
  const stock = (brand: string, name: string, manufacturer: string | null) =>
    ({ brand, name, manufacturer }) as FilmStock;

  it('keeps the sorted order and names a maker only when all share it', () => {
    const groups = groupByBrand([
      stock('Foma', '100', 'Foma Bohemia'),
      stock('Kodak', 'Gold', null),
      stock('foma', '200', 'Foma Bohemia'),
      stock('Kodak', 'Portra', 'Eastman'),
    ]);
    expect(groups.map(({ brand }) => brand)).toEqual(['Foma', 'Kodak']);
    expect(groups[0]!.stocks.map(({ name }) => name)).toEqual(['100', '200']);
    expect(groups.map(({ manufacturer }) => manufacturer)).toEqual([
      'Foma Bohemia',
      null,
    ]);
  });
});
