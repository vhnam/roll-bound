import type { FILM_PROCESSES } from '@roll-bound/contracts';

/** User-facing names for the development processes that stocks, labs and rolls share. */
export const FILM_PROCESS_LABELS = {
  'C-41': 'C-41',
  'E-6': 'E-6',
  'ECN-2': 'ECN-2',
  blackAndWhite: 'Black-and-white',
  other: 'Other',
} satisfies Record<(typeof FILM_PROCESSES)[number], string>;
