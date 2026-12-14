import type {
  FilmFormat,
  MotionPictureFilmFormat,
  StillFilmFormat,
} from '@roll-bound/contracts';

/** User-facing names for film formats. Keep both camera and stock forms aligned. */
export const FILM_FORMAT_LABELS: Record<FilmFormat, string> = {
  '35mm': '135 (35 mm)',
  '120': '120',
  '110': '110',
  '127': '127',
  sheet: 'Sheet film',
  perBack: 'Depends on the film back',
  other: 'Other',
};

export const STILL_FILM_FORMAT_LABELS: Record<StillFilmFormat, string> = {
  '135': '135 (35 mm)',
  '120': '120',
  '110': '110',
  '127': '127',
  sheet: 'Sheet film',
};

export const MOTION_PICTURE_FILM_FORMAT_LABELS: Record<
  MotionPictureFilmFormat,
  string
> = {
  '8mm': '8 mm',
  'Super 8': 'Super 8',
  '16mm': '16 mm',
  'Super 16': 'Super 16',
  '35mm': '35 mm',
  'Super 35': 'Super 35',
  '65mm': '65 mm',
};
