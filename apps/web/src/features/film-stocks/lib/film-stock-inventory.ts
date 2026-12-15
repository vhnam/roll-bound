import type { FilmProcess, FilmType } from '@roll-bound/contracts';

import {
  FILM_PROCESS_LABELS,
  FILM_TYPE_LABELS,
} from '#/features/film-stocks/constants/film-stocks.constants';
import {
  type FilmStockScopeRules,
  personalRules,
} from '#/features/film-stocks/lib/film-stock-scope';
import type { FilmStock } from '#/features/film-stocks/queries';

import {
  MOTION_PICTURE_FILM_FORMAT_LABELS,
  STILL_FILM_FORMAT_LABELS,
} from '#/shared/constants/film-format-labels';

export type FilmStockSource = 'all' | 'catalog' | 'mine';
export type FilmStockSort = 'title' | 'boxIso' | 'productionStatus';

export type FilmStockFilters = {
  source: FilmStockSource;
  status: 'all' | 'active' | 'archived';
  search: string;
  filmType: string;
  format: string;
  boxIso: string;
  process: string;
  showArchived: boolean;
  sort: FilmStockSort;
  direction: 'asc' | 'desc';
};

export const DEFAULT_FILM_STOCK_FILTERS: FilmStockFilters = {
  source: 'all',
  status: 'all',
  search: '',
  filmType: '',
  format: '',
  boxIso: '',
  process: '',
  showArchived: false,
  sort: 'title',
  direction: 'asc',
};

export const boxIsoKey = (stock: FilmStock) => stock.boxIso?.label ?? '';

export const boxIsoLabel = (stock: FilmStock) => {
  if (!stock.boxIso) return 'Not set';
  return stock.boxIso.label;
};

export function filmStockProcessRecommendationsLabel(
  recommendations: FilmStock['processRecommendations']
) {
  if (recommendations.length === 0) return 'Not set';
  const showIso = recommendations.length > 2;
  return recommendations
    .map(({ process, recommendedShootingIso }) => {
      const processLabel = FILM_PROCESS_LABELS[process];
      return showIso && recommendedShootingIso !== null
        ? `${processLabel} · ISO ${recommendedShootingIso}`
        : processLabel;
    })
    .join(', ');
}

export function filmStockFormatOptions(stocks: FilmStock[]) {
  const stillFormats = availableValues(
    stocks.flatMap((stock) => stock.formats)
  ).map((format) => ({
    value: `still:${format}`,
    label: `Still: ${STILL_FILM_FORMAT_LABELS[format]}`,
  }));
  const motionPictureFormats = availableValues(
    stocks.flatMap((stock) => stock.motionPictureFormats)
  ).map((format) => ({
    value: `cine:${format}`,
    label: `Cine: ${MOTION_PICTURE_FILM_FORMAT_LABELS[format]}`,
  }));
  return [...stillFormats, ...motionPictureFormats];
}

export type FilmStockFilterKey = 'filmType' | 'format' | 'boxIso' | 'process';

export type FilmStockFilterSpec = {
  key: FilmStockFilterKey;
  /** The filter's title, such as "Filter by film type". */
  label: string;
  /** Starts with the "All" option. */
  options: { value: string; label: string }[];
};

/**
 * The filters worth showing for `stocks`: one with fewer than two values to
 * choose from would not narrow anything, so it is left out.
 */
export function filmStockFilterOptions(
  stocks: FilmStock[]
): FilmStockFilterSpec[] {
  const specs = [
    {
      key: 'filmType' as const,
      label: 'Filter by film type',
      prefix: 'Type',
      values: availableValues(
        stocks.flatMap((stock) => (stock.filmType ? [stock.filmType] : []))
      ).map((value) => ({
        value,
        label: FILM_TYPE_LABELS[value as FilmType],
      })),
    },
    {
      key: 'format' as const,
      label: 'Filter by format',
      prefix: 'Format',
      values: filmStockFormatOptions(stocks),
    },
    {
      key: 'boxIso' as const,
      label: 'Filter by Box ISO',
      prefix: 'ISO',
      values: availableValues(
        stocks.flatMap((stock) => (stock.boxIso ? [boxIsoKey(stock)] : []))
      ).map((value) => ({ value, label: value })),
    },
    {
      key: 'process' as const,
      label: 'Filter by process',
      prefix: 'Process',
      values: availableValues(
        stocks.flatMap((stock) =>
          stock.processRecommendations.map(({ process }) => process)
        )
      ).map((value) => ({
        value,
        label: FILM_PROCESS_LABELS[value as FilmProcess],
      })),
    },
  ];
  return specs
    .filter(({ values }) => values.length > 1)
    .map(({ key, label, prefix, values }) => ({
      key,
      label,
      options: [
        { value: 'all', label: `${prefix}: All` },
        ...values.map((option) => ({
          value: option.value,
          label: `${prefix}: ${option.label}`,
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

function normalize(value: string) {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

export function matchesFilmStock(
  stock: FilmStock,
  filters: FilmStockFilters,
  rules: FilmStockScopeRules = personalRules
) {
  if (!rules.isInScope(stock, filters)) return false;
  const needle = normalize(filters.search);
  if (
    needle &&
    ![stock.brand, stock.name, stock.manufacturer ?? ''].some((value) =>
      normalize(value).includes(needle)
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

const compareText = (left: string, right: string) =>
  left.localeCompare(right, undefined, { sensitivity: 'base' });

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
  const source = params.get('source');
  const status = params.get('status');
  const sort = params.get('sort');
  const direction = params.get('direction');
  return {
    source: source === 'catalog' || source === 'mine' ? source : 'all',
    status: status === 'active' || status === 'archived' ? status : 'all',
    search: params.get('search') ?? '',
    filmType: params.get('type') ?? '',
    format: params.get('format') ?? '',
    boxIso: params.get('iso') ?? '',
    process: params.get('process') ?? '',
    showArchived: params.get('archived') === 'true',
    sort: sort === 'boxIso' || sort === 'productionStatus' ? sort : 'title',
    direction: direction === 'desc' ? 'desc' : 'asc',
  };
}

export function writeFilmStockFilters(filters: FilmStockFilters) {
  const params = new URLSearchParams();
  if (filters.status !== 'all') params.set('status', filters.status);
  if (filters.source !== 'all') params.set('source', filters.source);
  if (filters.search) params.set('search', filters.search);
  if (filters.filmType) params.set('type', filters.filmType);
  if (filters.format) params.set('format', filters.format);
  if (filters.boxIso) params.set('iso', filters.boxIso);
  if (filters.process) params.set('process', filters.process);
  if (filters.showArchived) params.set('archived', 'true');
  if (filters.sort !== 'title') params.set('sort', filters.sort);
  if (filters.direction !== 'asc') params.set('direction', filters.direction);
  return params.toString();
}
