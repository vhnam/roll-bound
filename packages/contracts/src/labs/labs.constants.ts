export const LAB_OPERATING_STATUSES = [
  'open',
  'temporarilyClosed',
  'permanentlyClosed',
  'unknown',
] as const;

// Push/pull and scanning: whether the lab is known to offer it.
export const LAB_SERVICE_ANSWERS = ['yes', 'no', 'unknown'] as const;

export const LAB_STATUSES = ['active', 'archived'] as const;

export type LabOperatingStatus = (typeof LAB_OPERATING_STATUSES)[number];
export type LabServiceAnswer = (typeof LAB_SERVICE_ANSWERS)[number];
export type LabStatus = (typeof LAB_STATUSES)[number];
