import {
  FILM_ROLL_FORMATS,
  FILM_ROLL_STATUSES,
  FILM_TYPES,
  type FilmRoll,
} from '@roll-bound/contracts';
import { nextIsoMonth } from '@roll-bound/ui/lib/date';

export type ExpiryStatus = 'expired' | 'expiresSoon' | 'notExpired' | 'unknown';

export function expiryStatus(
  roll: FilmRoll,
  today = new Date()
): ExpiryStatus | null {
  if (!roll.expiryYear) return 'unknown';
  if (!roll.expiryMonth) return null;
  const end = new Date(roll.expiryYear, roll.expiryMonth, 0);
  const current = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  if (end < current) return 'expired';
  const warning = new Date(current);
  const day = warning.getDate();
  warning.setDate(1);
  warning.setMonth(warning.getMonth() + 3);
  warning.setDate(
    Math.min(
      day,
      new Date(warning.getFullYear(), warning.getMonth() + 1, 0).getDate()
    )
  );
  return end <= warning ? 'expiresSoon' : 'notExpired';
}

export function expiryLabel(
  roll: Pick<FilmRoll, 'expiryYear' | 'expiryMonth'>,
  notRecorded: string
) {
  return roll.expiryYear
    ? `${roll.expiryMonth ? `${String(roll.expiryMonth).padStart(2, '0')}/` : ''}${roll.expiryYear}`
    : notRecorded;
}

export function groupRolls(
  available: FilmRoll[],
  matching: FilmRoll[],
  today = new Date()
) {
  const groups = new Map<
    string,
    {
      roll: FilmRoll;
      count: number;
      expired: number;
      earliest: FilmRoll | null;
    }
  >();
  const matchingKeys = new Set(
    matching.map((roll) => `${roll.filmStockId}:${roll.format}`)
  );
  for (const roll of available) {
    const key = `${roll.filmStockId}:${roll.format}`;
    if (!matchingKeys.has(key)) continue;
    const group = groups.get(key) ?? {
      roll,
      count: 0,
      expired: 0,
      earliest: null,
    };
    group.count += 1;
    if (expiryStatus(roll, today) === 'expired') group.expired += 1;
    if (
      roll.expiryYear &&
      (!group.earliest ||
        roll.expiryYear < group.earliest.expiryYear! ||
        (roll.expiryYear === group.earliest.expiryYear &&
          (!roll.expiryMonth ||
            (group.earliest.expiryMonth &&
              roll.expiryMonth < group.earliest.expiryMonth))))
    )
      group.earliest = roll;
    groups.set(key, group);
  }
  return [...groups.values()].sort((first, second) =>
    `${first.roll.stock.brand} ${first.roll.stock.name} ${first.roll.format}`.localeCompare(
      `${second.roll.stock.brand} ${second.roll.stock.name} ${second.roll.format}`
    )
  );
}

/** Home's warning: the available rolls inside the warning period, grouped. */
export function groupExpiringSoon(all: FilmRoll[], today = new Date()) {
  const soon = all.filter(
    (roll) =>
      roll.status === 'inStock' && expiryStatus(roll, today) === 'expiresSoon'
  );
  return groupRolls(soon, soon, today);
}

export type RollFilters = {
  search: string;
  digitized: string;
  /** A status, or 'all'. */
  status: string;
  /** A film stock id, or 'all'. */
  stockId: string;
  view: 'roll' | 'stock';
  /** An expiry status, or 'all'. */
  expiry: string;
  /** "yyyy-mm", or '' for any. */
  before: string;
  /** A roll format, or 'all'. */
  format: string;
  /** A film type, or 'all'. */
  type: string;
  sort: 'added' | 'title' | 'expiry' | 'statusDate';
  direction: 'asc' | 'desc';
};

const EXPIRY_STATUSES = ['expired', 'expiresSoon', 'notExpired', 'unknown'];

/** The filters a list link carries; a value it does not know counts as unset. */
export function readRollFilters(params: URLSearchParams): RollFilters {
  const one = (name: string, allowed: readonly string[], fallback: string) => {
    const value = params.get(name);
    return value !== null && allowed.includes(value) ? value : fallback;
  };
  const sort = params.get('sort');
  return {
    search: params.get('search') ?? '',
    digitized: one('digitized', ['yes', 'no'], 'all'),
    status: one('status', ['all', ...FILM_ROLL_STATUSES], 'inStock'),
    stockId: params.get('stock') || 'all',
    view: params.get('view') === 'stock' ? 'stock' : 'roll',
    expiry: one('expiry', EXPIRY_STATUSES, 'all'),
    before: params.get('before') || '',
    format: one('format', FILM_ROLL_FORMATS, 'all'),
    type: one('type', FILM_TYPES, 'all'),
    sort:
      sort === 'expiry' || sort === 'title' || sort === 'statusDate'
        ? sort
        : 'added',
    direction: params.get('direction') === 'asc' ? 'asc' : 'desc',
  };
}

const expiryKey = (roll: FilmRoll) =>
  `${roll.expiryYear}-${String(roll.expiryMonth).padStart(2, '0')}`;

function expiresBefore(roll: FilmRoll, before: string) {
  if (!roll.expiryYear) return false;
  const year = Number(before.slice(0, 4));
  return (
    roll.expiryYear < year ||
    (roll.expiryYear === year && !!roll.expiryMonth && expiryKey(roll) < before)
  );
}

/** The latest date recorded for anything that happened to the roll. */
// shortcut: discard and return to stock save no date of their own, so such a roll
// sorts by its last dated step; add a status date column if that is not enough.
function statusDate(roll: FilmRoll) {
  return [
    roll.receivedDate,
    roll.loading?.loadedDate,
    roll.loading?.unloadedDate,
    roll.submissionDate,
    roll.developedDate,
    ...roll.scans.map((scan) => scan.scanDate),
  ].reduce<string>(
    (latest, date) => (date && date > latest ? date : latest),
    ''
  );
}

function sortValue(roll: FilmRoll, sort: RollFilters['sort']) {
  if (sort === 'statusDate') return statusDate(roll);
  if (sort === 'added') return roll.createdAt;
  if (sort === 'title')
    return `${roll.stock.brand} ${roll.stock.name} ${roll.format}`;
  return roll.expiryYear
    ? `${String(roll.expiryYear).padStart(4, '0')}-${String(roll.expiryMonth ?? 0).padStart(2, '0')}`
    : '';
}

const searchText = (roll: FilmRoll) =>
  [
    roll.shortId,
    `${roll.stock.brand} ${roll.stock.name}`,
    roll.stock.manufacturer,
    roll.negativeCode,
    roll.developmentLabName,
    ...roll.scans.map((scan) => scan.labName),
    roll.loading?.cameraTitle,
  ]
    .filter(Boolean)
    // A line break, so a search cannot run from one field into the next.
    .join('\n')
    .toLowerCase();

/** Everything the list shows for `all` rolls under `filters`. */
export function queryRolls(
  all: FilmRoll[],
  filters: RollFilters,
  today = new Date()
) {
  const { search, status, stockId, expiry, before, format, type, digitized } =
    filters;
  const needle = search.trim().toLowerCase();
  const rows = all
    .filter(
      (roll) =>
        (status === 'all' || roll.status === status) &&
        (digitized === 'all' ||
          roll.scans.length > 0 === (digitized === 'yes')) &&
        (stockId === 'all' || roll.filmStockId === stockId) &&
        (format === 'all' || roll.format === format) &&
        (type === 'all' || roll.stock.filmType === type) &&
        (expiry === 'all' || expiryStatus(roll, today) === expiry) &&
        (!before || expiresBefore(roll, before)) &&
        searchText(roll).includes(needle)
    )
    .sort((first, second) => {
      const firstValue = sortValue(first, filters.sort);
      const secondValue = sortValue(second, filters.sort);
      // Rolls with no date to sort by come last, whichever way the list runs.
      if ((!firstValue || !secondValue) && firstValue !== secondValue)
        return firstValue ? -1 : secondValue ? 1 : 0;
      return (
        firstValue.localeCompare(secondValue) *
        (filters.direction === 'asc' ? 1 : -1)
      );
    });

  const stocks = [
    ...new Map(
      all.map((roll) => [
        roll.filmStockId,
        `${roll.stock.brand} ${roll.stock.name}`,
      ])
    ).entries(),
  ].sort((first, second) => first[1].localeCompare(second[1]));
  // The months rolls expire in, and the month after the last, so every roll can be included.
  const months = new Set(
    all.flatMap((roll) =>
      roll.expiryYear && roll.expiryMonth ? [expiryKey(roll)] : []
    )
  );
  const last = [...months].sort().at(-1);
  if (last) months.add(nextIsoMonth(last));

  const statusCounts: Record<string, number> = { all: all.length };
  for (const roll of all)
    statusCounts[roll.status] = (statusCounts[roll.status] ?? 0) + 1;

  const activeCount = [
    digitized !== 'all',
    stockId !== 'all',
    format !== 'all',
    type !== 'all',
    expiry !== 'all',
    !!before,
  ].filter(Boolean).length;
  return {
    rows,
    groups: groupRolls(
      all.filter((roll) => roll.status === 'inStock'),
      rows,
      today
    ),
    options: {
      stocks,
      formats: [...new Set(all.map((roll) => roll.format))].sort(),
      expiryMonths: [...months].sort(),
    },
    statusCounts,
    /** The filters the Filters button counts; the search has its own box. */
    activeCount,
    /** Any narrowing at all, the search included: the Clear button and the empty list. */
    isFiltered: activeCount > 0 || !!search,
  };
}
