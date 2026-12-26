import type { useTranslations } from 'next-intl';

import type { FilmProcess, FilmType } from '@roll-bound/contracts';

import {
  type FilmStockScopeRules,
  personalRules,
} from '#/features/film-stocks/lib/film-stock-scope';
import type { FilmStock } from '#/features/film-stocks/queries';

import type { Labels } from '#/shared/hooks/use-labels';
import {
  compareText,
  normalizeSearch,
  readCatalogQuery,
  type SortDirection,
  writeCatalogQuery,
} from '#/shared/lib/catalog/catalog-query';
import type {
  CatalogSource,
  CatalogStatusFilter,
} from '#/shared/lib/catalog/catalog-scope';

export type FilmStockSort = 'title' | 'boxIso' | 'productionStatus';

export type FilmStockFilters = {
  source: CatalogSource;
  status: CatalogStatusFilter;
  search: string;
  filmType: string;
  format: string;
  boxIso: string;
  process: string;
  sort: FilmStockSort;
  direction: SortDirection;
};

export const DEFAULT_FILM_STOCK_FILTERS: FilmStockFilters = {
  source: 'all',
  status: 'all',
  search: '',
  filmType: '',
  format: '',
  boxIso: '',
  process: '',
  sort: 'title',
  direction: 'asc',
};

export const boxIsoKey = (stock: FilmStock) => stock.boxIso?.label ?? '';

export const boxIsoLabel = (stock: FilmStock, labels: Labels) =>
  stock.boxIso ? stock.boxIso.label : labels.notSet;

export function filmStockProcessRecommendationsLabel(
  recommendations: FilmStock['processRecommendations'],
  labels: Labels
) {
  if (recommendations.length === 0) return labels.notSet;
  const showIso = recommendations.length > 2;
  return recommendations
    .map(({ process, recommendedShootingIso }) => {
      const processLabel = labels.process(process);
      return showIso && recommendedShootingIso !== null
        ? `${processLabel} · ISO ${recommendedShootingIso}`
        : processLabel;
    })
    .join(', ');
}

export function filmStockFormatOptions(stocks: FilmStock[], labels: Labels) {
  const stillFormats = availableValues(
    stocks.flatMap((stock) => stock.formats)
  ).map((format) => ({
    value: `still:${format}`,
    label: labels.stillFormatTagged(format),
  }));
  const motionPictureFormats = availableValues(
    stocks.flatMap((stock) => stock.motionPictureFormats)
  ).map((format) => ({
    value: `cine:${format}`,
    label: labels.motionFormatTagged(format),
  }));
  return [...stillFormats, ...motionPictureFormats];
}

export type FilmStockFilterKey = 'filmType' | 'format' | 'boxIso' | 'process';

export type FilmStockFilterSpec = {
  key: FilmStockFilterKey;
  /** The filter's title, such as "Filter by film type". */
  label: string;
  /** The name of the filter's search box. */
  searchLabel: string;
  /** Starts with the "All" option. */
  options: { value: string; label: string }[];
};

/**
 * The filters worth showing for `stocks`: one with fewer than two values to
 * choose from would not narrow anything, so it is left out.
 */
export function filmStockFilterOptions(
  stocks: FilmStock[],
  labels: Labels,
  translate: ReturnType<typeof useTranslations<'filmStocks'>>
): FilmStockFilterSpec[] {
  const specs = [
    {
      key: 'filmType' as const,
      label: translate('filterType'),
      searchLabel: translate('searchType'),
      prefix: translate('prefixType'),
      values: availableValues(
        stocks.flatMap((stock) => (stock.filmType ? [stock.filmType] : []))
      ).map((value) => ({
        value,
        label: labels.filmType(value as FilmType),
      })),
    },
    {
      key: 'format' as const,
      label: translate('filterFormat'),
      searchLabel: translate('searchFormat'),
      prefix: translate('prefixFormat'),
      values: filmStockFormatOptions(stocks, labels),
    },
    {
      key: 'boxIso' as const,
      label: translate('filterIso'),
      searchLabel: translate('searchIso'),
      prefix: translate('prefixIso'),
      values: availableValues(
        stocks.flatMap((stock) => (stock.boxIso ? [boxIsoKey(stock)] : []))
      ).map((value) => ({ value, label: value })),
    },
    {
      key: 'process' as const,
      label: translate('filterProcess'),
      searchLabel: translate('searchProcess'),
      prefix: translate('prefixProcess'),
      values: availableValues(
        stocks.flatMap((stock) =>
          stock.processRecommendations.map(({ process }) => process)
        )
      ).map((value) => ({
        value,
        label: labels.process(value as FilmProcess),
      })),
    },
  ];
  return specs
    .filter(({ values }) => values.length > 1)
    .map(({ key, label, searchLabel, prefix, values }) => ({
      key,
      label,
      searchLabel,
      options: [
        { value: 'all', label: translate('prefixAll', { prefix }) },
        ...values.map((option) => ({
          value: option.value,
          label: translate('prefixed', { prefix, value: option.label }),
        })),
      ],
    }));
}

/** Whether the search or a filter narrows the list; the tabs and sorting do not count. */
export const hasActiveFilters = (filters: FilmStockFilters) =>
  !!(
    filters.search ||
    filters.filmType ||
    filters.format ||
    filters.boxIso ||
    filters.process
  );

export function matchesFilmStock(
  stock: FilmStock,
  filters: FilmStockFilters,
  rules: FilmStockScopeRules = personalRules
) {
  if (!rules.isInScope(stock, filters)) return false;
  const needle = normalizeSearch(filters.search);
  if (
    needle &&
    ![stock.brand, stock.name, stock.manufacturer ?? ''].some((value) =>
      normalizeSearch(value).includes(needle)
    )
  ) {
    return false;
  }
  if (filters.filmType && stock.filmType !== filters.filmType) return false;
  if (filters.format) {
    const separator = filters.format.indexOf(':');
    const family = separator < 0 ? 'still' : filters.format.slice(0, separator);
    const format =
      separator < 0 ? filters.format : filters.format.slice(separator + 1);
    if (family === 'cine') {
      if (
        !stock.motionPictureFormats.includes(
          format as FilmStock['motionPictureFormats'][number]
        )
      ) {
        return false;
      }
    } else if (
      !stock.formats.includes(
        (format === '35mm' ? '135' : format) as FilmStock['formats'][number]
      )
    ) {
      return false;
    }
  }
  if (filters.boxIso && boxIsoKey(stock) !== filters.boxIso) return false;
  if (
    filters.process &&
    !stock.processRecommendations.some(
      (recommendation) => recommendation.process === filters.process
    )
  ) {
    return false;
  }
  return true;
}

function compareBoxIso(left: FilmStock, right: FilmStock) {
  const leftIso = left.boxIso?.min ?? Number.POSITIVE_INFINITY;
  const rightIso = right.boxIso?.min ?? Number.POSITIVE_INFINITY;
  return leftIso - rightIso;
}

export function compareFilmStocks(
  left: FilmStock,
  right: FilmStock,
  sort: FilmStockSort,
  direction: 'asc' | 'desc'
) {
  let comparison = 0;
  if (sort === 'title') {
    comparison = compareText(
      `${left.brand} ${left.name}`,
      `${right.brand} ${right.name}`
    );
  } else if (sort === 'boxIso') {
    comparison = compareBoxIso(left, right);
  } else {
    comparison = compareText(left.productionStatus, right.productionStatus);
  }
  if (direction === 'desc') comparison *= -1;
  return (
    comparison ||
    compareText(`${left.brand} ${left.name}`, `${right.brand} ${right.name}`) ||
    left.id.localeCompare(right.id)
  );
}

export function filterFilmStocks(
  stocks: FilmStock[],
  filters: FilmStockFilters,
  rules: FilmStockScopeRules = personalRules
) {
  return stocks
    .filter((stock) => matchesFilmStock(stock, filters, rules))
    .sort((left, right) =>
      compareFilmStocks(left, right, filters.sort, filters.direction)
    );
}

export function availableValues<Value extends string | number>(
  values: Value[]
) {
  return [...new Set(values)].sort((left, right) =>
    String(left).localeCompare(String(right), undefined, { numeric: true })
  );
}

export function readFilmStockFilters(
  params: URLSearchParams
): FilmStockFilters {
  const sort = params.get('sort');
  return {
    ...readCatalogQuery(params),
    search: params.get('search') ?? '',
    filmType: params.get('type') ?? '',
    format: params.get('format') ?? '',
    boxIso: params.get('iso') ?? '',
    process: params.get('process') ?? '',
    sort: sort === 'boxIso' || sort === 'productionStatus' ? sort : 'title',
  };
}

export function writeFilmStockFilters(filters: FilmStockFilters) {
  return writeCatalogQuery(filters, (params) => {
    if (filters.search) params.set('search', filters.search);
    if (filters.filmType) params.set('type', filters.filmType);
    if (filters.format) params.set('format', filters.format);
    if (filters.boxIso) params.set('iso', filters.boxIso);
    if (filters.process) params.set('process', filters.process);
    if (filters.sort !== 'title') params.set('sort', filters.sort);
  });
}

/** Brand groups in the order the sorted list first meets them; the sort holds inside each. */
export function groupByBrand(stocks: FilmStock[]) {
  const groups = new Map<string, FilmStock[]>();
  for (const stock of stocks) {
    const key = stock.brand.toLocaleLowerCase();
    const group = groups.get(key);
    if (group) group.push(stock);
    else groups.set(key, [stock]);
  }
  return [...groups].map(([key, items]) => {
    const { brand, manufacturer } = items[0]!;
    // Named once by the brand when every stock in it has the same maker.
    const isShared =
      manufacturer !== brand &&
      items.every((item) => item.manufacturer === manufacturer);
    return {
      key,
      brand,
      manufacturer: isShared ? manufacturer : null,
      stocks: items,
    };
  });
}
