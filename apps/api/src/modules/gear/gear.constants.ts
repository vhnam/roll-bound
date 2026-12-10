export const FILM_FORMATS = [
  '35mm',
  '120',
  '110',
  '127',
  'sheet',
  'perBack',
  'other',
] as const;

// A mount lists only real formats: "perBack" and "other" cameras accept every mount.
export const MOUNT_FORMATS = ['35mm', '120', '110', '127', 'sheet'] as const;

export const MOUNT_STATUSES = ['active', 'retired'] as const;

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
