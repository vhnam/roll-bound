import type { FilmRoll } from '@roll-bound/contracts';

/** The badge color of each roll status. The label still names the status. */
export const ROLL_STATUS_VARIANTS = {
  inStock: 'secondary',
  loaded: 'default',
  exposed: 'warning',
  sentToLab: 'info',
  developed: 'success',
  discarded: 'destructive',
} as const satisfies Record<FilmRoll['status'], string>;
