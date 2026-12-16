import {
  FILM_PROCESSES,
  LAB_OPERATING_STATUSES,
  STILL_FILM_FORMATS,
  type Lab,
  type LabDetail,
} from '@roll-bound/contracts';

import {
  OPERATING_STATUS_LABELS,
  countryName,
} from '#/features/labs/constants/labs.constants';
import { personalLabRules } from '#/features/labs/lib/lab-scope';

import { STILL_FILM_FORMAT_LABELS } from '#/shared/constants/film-format-labels';
import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';
import {
  compareText,
  normalizeSearch,
  readCatalogQuery,
  type SortDirection,
  writeCatalogQuery,
} from '#/shared/lib/catalog/catalog-query';
import type {
  CatalogScopeRules,
  CatalogSource,
  CatalogStatusFilter,
} from '#/shared/lib/catalog/catalog-scope';

export type LabSort = 'name' | 'city' | 'favorites';

/** A lab as shown; only the caller's own routes carry the caller's star and notes. */
export type ListedLab = Lab &
  Partial<Pick<LabDetail, 'favorite' | 'preferenceVersion' | 'notes'>>;

export type LabFilters = {
  source: CatalogSource;
  status: CatalogStatusFilter;
  search: string;
  country: string;
  format: string;
  process: string;
  pushPull: string;
  scanning: string;
  scanner: string;
  operatingStatus: string;
  favoritesOnly: boolean;
  sort: LabSort;
  direction: SortDirection;
};

export type LabFilterKey =
  | 'country'
  | 'format'
  | 'process'
  | 'pushPull'
  | 'scanning'
  | 'scanner'
  | 'operatingStatus';

export const DEFAULT_LAB_FILTERS: LabFilters = {
  source: 'all',
  status: 'all',
  search: '',
  country: '',
  format: '',
  process: '',
  pushPull: '',
  scanning: '',
  scanner: '',
  operatingStatus: '',
  favoritesOnly: false,
  sort: 'name',
  direction: 'asc',
};

// The query-string name of each filter.
const FILTER_PARAMS: Record<LabFilterKey, string> = {
  country: 'country',
  format: 'format',
  process: 'process',
  pushPull: 'pushPull',
  scanning: 'scanning',
  scanner: 'scanner',
  operatingStatus: 'operating',
};
const FILTER_KEYS = Object.keys(FILTER_PARAMS) as LabFilterKey[];

// The lab field each filter reads.
const FILTER_FIELDS = {
  country: 'country',
  format: 'filmFormats',
  process: 'developmentProcesses',
  pushPull: 'pushPull',
  scanning: 'scanning',
  scanner: 'scannerIds',
  operatingStatus: 'operatingStatus',
} as const satisfies Record<LabFilterKey, keyof Lab>;

/** "City, Country", from what is recorded. */
export const labPlace = (lab: Lab) =>
  [lab.city, lab.country && countryName(lab.country)]
    .filter(Boolean)
    .join(', ');

/** Whether the search or a filter narrows the list; the tabs and sorting do not count. */
export const hasActiveFilters = (filters: LabFilters) =>
  !!filters.search ||
  filters.favoritesOnly ||
  FILTER_KEYS.some((key) => filters[key]);

const NO_IDS: ReadonlySet<string> = new Set();

export function matchesLab(
  lab: ListedLab,
  filters: LabFilters,
  rules: CatalogScopeRules = personalLabRules,
  kept: ReadonlySet<string> = NO_IDS
) {
  if (!rules.isInScope(lab, filters)) return false;
  if (filters.favoritesOnly && !lab.favorite && !kept.has(lab.id)) return false;
  const needle = normalizeSearch(filters.search);
  if (
    needle &&
    ![
      lab.name,
      lab.city ?? '',
      lab.country ? countryName(lab.country) : '',
    ].some((value) => normalizeSearch(value).includes(needle))
  ) {
    return false;
  }
  // A service filter matches only a confirmed value: not recorded is never "no".
  return FILTER_KEYS.every(
    (key) => !filters[key] || recordsValue(lab, key, filters[key])
  );
}

function recordsValue(lab: Lab, key: LabFilterKey, value: string) {
  const recorded: unknown = lab[FILTER_FIELDS[key]];
  return Array.isArray(recorded)
    ? recorded.includes(value)
    : recorded === value;
}

function compareLabs(left: ListedLab, right: ListedLab, filters: LabFilters) {
  let comparison = 0;
  if (filters.sort === 'favorites') {
    // Favorites stay first either way; the direction orders names within each group.
    comparison = Number(!left.favorite) - Number(!right.favorite);
    if (!comparison) {
      comparison = compareText(left.name, right.name);
      if (filters.direction === 'desc') comparison *= -1;
    }
  } else if (filters.sort === 'city') {
    // Labs without a city go last, whichever way the list is sorted.
    if (!left.city || !right.city) {
      comparison = Number(!left.city) - Number(!right.city);
    } else {
      comparison = compareText(left.city, right.city);
      if (filters.direction === 'desc') comparison *= -1;
    }
  } else {
    comparison = compareText(left.name, right.name);
    if (filters.direction === 'desc') comparison *= -1;
  }
  return (
    comparison ||
    compareText(left.name, right.name) ||
    left.id.localeCompare(right.id)
  );
}

export function filterLabs<Item extends ListedLab>(
  labs: Item[],
  filters: LabFilters,
  rules: CatalogScopeRules = personalLabRules,
  /** Unstarred under Favorites only, but kept in place until the list changes. */
  kept?: ReadonlySet<string>
) {
  return labs
    .filter((lab) => matchesLab(lab, filters, rules, kept))
    .sort((left, right) => compareLabs(left, right, filters));
}

type Option = { value: string; label: string };

export type LabFilterSpec = {
  key: LabFilterKey;
  /** The filter's title, such as "Filter by country". */
  label: string;
  /** Starts with the "All" option. */
  options: Option[];
};

/** The filters for `labs`, each offering only the values some lab has. */
export function labFilterOptions(labs: Lab[]): LabFilterSpec[] {
  const has = (key: LabFilterKey, value: string) =>
    labs.some((lab) => recordsValue(lab, key, value));
  const confirmed = <Value extends string>(
    key: LabFilterKey,
    values: readonly Value[],
    labels: Record<Value, string>
  ) =>
    values
      .filter((value) => has(key, value))
      .map((value) => ({ value, label: `Confirmed: ${labels[value]}` }));
  const answers = (key: LabFilterKey, prefix: string) =>
    (['yes', 'no'] as const)
      .filter((value) => has(key, value))
      .map((value) => ({
        value,
        label: `${prefix}: ${value === 'yes' ? 'Yes' : 'No'}`,
      }));
  const countries = [
    ...new Set(labs.flatMap((lab) => (lab.country ? [lab.country] : []))),
  ]
    .map((code) => ({ value: code, label: `Country: ${countryName(code)}` }))
    .sort((left, right) => compareText(left.label, right.label));

  const specs: (LabFilterSpec & { all: string })[] = [
    {
      key: 'country',
      label: 'Filter by country',
      all: 'Country',
      options: countries,
    },
    {
      key: 'format',
      label: 'Filter by film format',
      all: 'Format',
      options: confirmed(
        'format',
        STILL_FILM_FORMATS,
        STILL_FILM_FORMAT_LABELS
      ),
    },
    {
      key: 'process',
      label: 'Filter by development process',
      all: 'Development',
      options: confirmed('process', FILM_PROCESSES, FILM_PROCESS_LABELS),
    },
    {
      key: 'pushPull',
      label: 'Filter by push/pull',
      all: 'Push/pull',
      options: answers('pushPull', 'Push/pull'),
    },
    {
      key: 'scanning',
      label: 'Filter by scanning',
      all: 'Scanning',
      options: answers('scanning', 'Scanning'),
    },
    {
      key: 'scanner',
      label: 'Filter by scanner model',
      all: 'Scanner model',
      options: [
        ...new Map(
          labs.flatMap((lab) =>
            lab.scanners.map(
              (scanner) =>
                [
                  scanner.id,
                  {
                    value: scanner.id,
                    label: `${scanner.name}${scanner.status === 'archived' ? ' (Archived)' : ''}`,
                  },
                ] as const
            )
          )
        ).values(),
      ].sort((left, right) => compareText(left.label, right.label)),
    },
    {
      key: 'operatingStatus',
      label: 'Filter by operating status',
      all: 'Operating status',
      options: LAB_OPERATING_STATUSES.filter((value) =>
        has('operatingStatus', value)
      ).map((value) => ({
        value,
        label: `Operating status: ${OPERATING_STATUS_LABELS[value]}`,
      })),
    },
  ];
  return specs
    .filter(({ options }) => options.length > 0)
    .map(({ key, label, all, options }) => ({
      key,
      label,
      options: [{ value: 'all', label: `${all}: All` }, ...options],
    }));
}

export function readLabFilters(params: URLSearchParams): LabFilters {
  const sort = params.get('sort');
  return {
    ...DEFAULT_LAB_FILTERS,
    ...readCatalogQuery(params),
    search: params.get('search') ?? '',
    ...Object.fromEntries(
      FILTER_KEYS.map((key) => [key, params.get(FILTER_PARAMS[key]) ?? ''])
    ),
    favoritesOnly: params.get('favorites') === '1',
    sort: sort === 'city' || sort === 'favorites' ? sort : 'name',
  };
}

export function writeLabFilters(filters: LabFilters) {
  return writeCatalogQuery(filters, (params) => {
    if (filters.search) params.set('search', filters.search);
    for (const key of FILTER_KEYS) {
      if (filters[key]) params.set(FILTER_PARAMS[key], filters[key]);
    }
    if (filters.favoritesOnly) params.set('favorites', '1');
    if (filters.sort !== 'name') params.set('sort', filters.sort);
  });
}
