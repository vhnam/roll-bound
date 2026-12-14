export const FILM_TYPES = [
  'colorNegative',
  'blackAndWhiteNegative',
  'colorReversal',
  'blackAndWhiteReversal',
  'other',
] as const;

export const STILL_FILM_FORMATS = [
  '135',
  '120',
  '110',
  '127',
  'sheet',
] as const;

export const FILM_FORMAT_FAMILIES = ['still', 'motionPicture'] as const;

export const MOTION_PICTURE_FILM_FORMATS = [
  '8mm',
  'Super 8',
  '16mm',
  'Super 16',
  '35mm',
  'Super 35',
  '65mm',
] as const;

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
export type StillFilmFormat = (typeof STILL_FILM_FORMATS)[number];
export type FilmFormatFamily = (typeof FILM_FORMAT_FAMILIES)[number];
export type MotionPictureFilmFormat =
  (typeof MOTION_PICTURE_FILM_FORMATS)[number];
export type FilmProcess = (typeof FILM_PROCESSES)[number];
export type ColorBalance = (typeof COLOR_BALANCES)[number];
export type FilmProductionStatus = (typeof FILM_PRODUCTION_STATUSES)[number];
export type FilmStockStatus = (typeof FILM_STOCK_STATUSES)[number];
