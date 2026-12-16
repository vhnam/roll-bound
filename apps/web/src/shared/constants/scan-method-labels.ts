import type { SCAN_METHODS } from '@roll-bound/contracts';

export const SCAN_METHOD_LABELS: Record<(typeof SCAN_METHODS)[number], string> =
  {
    scanner: 'Scanner',
    camera: 'Camera',
    other: 'Other',
    unknown: 'Unknown',
  };
