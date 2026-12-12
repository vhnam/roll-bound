export const FILM_FORMATS = [
  '35mm',
  '120',
  '110',
  '127',
  'sheet',
  'perBack',
  'other',
] as const;

export const LENS_TYPES = ['fixed', 'interchangeable'] as const;

export const OWNERSHIPS = ['owned', 'previouslyOwned'] as const;

export const CONDITIONS = [
  'mint',
  'excellent',
  'good',
  'fair',
  'poor',
] as const;

export const GEAR_COLLECTIONS = ['cameras', 'lenses'] as const;

export type FilmFormat = (typeof FILM_FORMATS)[number];
export type LensType = (typeof LENS_TYPES)[number];
export type Ownership = (typeof OWNERSHIPS)[number];
export type Condition = (typeof CONDITIONS)[number];
export type GearCollection = (typeof GEAR_COLLECTIONS)[number];
