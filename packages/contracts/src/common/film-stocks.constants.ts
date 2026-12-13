export const FILM_TYPES = [
  'colorNegative',
  'blackAndWhiteNegative',
  'colorReversal',
  'blackAndWhiteReversal',
  'other',
] as const;

export const FILM_SIZES = ['35mm', '120', '110', '127', 'sheet'] as const;

export const FILM_PROCESSES = [
  'C-41',
  'E-6',
  'ECN-2',
  'blackAndWhite',
  'other',
] as const;

export const COLOR_BALANCES = ['daylight', 'tungsten', 'unspecified'] as const;

export const FILM_PRODUCTION_STATUSES = [
  'inProduction',
  'discontinued',
  'unknown',
] as const;

export const FILM_STOCK_STATUSES = ['active', 'archived'] as const;

export type FilmType = (typeof FILM_TYPES)[number];
export type FilmSize = (typeof FILM_SIZES)[number];
export type FilmProcess = (typeof FILM_PROCESSES)[number];
export type ColorBalance = (typeof COLOR_BALANCES)[number];
export type FilmProductionStatus = (typeof FILM_PRODUCTION_STATUSES)[number];
export type FilmStockStatus = (typeof FILM_STOCK_STATUSES)[number];
