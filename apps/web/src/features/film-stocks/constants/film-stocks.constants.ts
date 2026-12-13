import type {
  COLOR_BALANCES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_SIZES,
  FILM_TYPES,
} from '@roll-bound/contracts';

export const FILM_STOCKS_PATH = '/film/stocks';
export const NEW_FILM_STOCK_PATH = `${FILM_STOCKS_PATH}/new`;
export const filmStockPath = (id: string) =>
  `${FILM_STOCKS_PATH}/${encodeURIComponent(id)}`;
export const filmStockEditPath = (id: string) => `${filmStockPath(id)}/edit`;

export const FILM_TYPE_LABELS = {
  colorNegative: 'Color negative',
  blackAndWhiteNegative: 'Black-and-white negative',
  colorReversal: 'Color reversal',
  blackAndWhiteReversal: 'Black-and-white reversal',
  other: 'Other',
} satisfies Record<(typeof FILM_TYPES)[number], string>;

export const FILM_SIZE_LABELS = {
  '35mm': '35mm',
  '120': '120',
  '110': '110',
  '127': '127',
  sheet: 'Sheet film',
} satisfies Record<(typeof FILM_SIZES)[number], string>;

export const FILM_PROCESS_LABELS = {
  'C-41': 'C-41',
  'E-6': 'E-6',
  'ECN-2': 'ECN-2',
  blackAndWhite: 'Black-and-white',
  other: 'Other',
} satisfies Record<(typeof FILM_PROCESSES)[number], string>;

export const COLOR_BALANCE_LABELS = {
  daylight: 'Daylight',
  tungsten: 'Tungsten',
  unspecified: 'Unspecified',
} satisfies Record<(typeof COLOR_BALANCES)[number], string>;

export const PRODUCTION_STATUS_LABELS = {
  inProduction: 'In production',
  discontinued: 'Discontinued',
  unknown: 'Unknown',
} satisfies Record<(typeof FILM_PRODUCTION_STATUSES)[number], string>;
