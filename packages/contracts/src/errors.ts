// The error body of the api: a stable code for clients, a message for people, and
// for INVALID_INPUT the reason for each field path ("builtInLens.focalMaxMm").
export type ApiErrorBody = {
  code: string;
  message: string;
  fields?: Record<string, string>;
};

export const ERROR_CODES = {
  INVALID_INPUT: 'INVALID_INPUT',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  ORIGIN_DENIED: 'ORIGIN_DENIED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  // Gear writes.
  ID_IN_USE: 'ID_IN_USE',
  ITEM_DELETED: 'ITEM_DELETED',
  STALE_VERSION: 'STALE_VERSION',
  GEAR_HAS_HISTORY: 'GEAR_HAS_HISTORY',
  CAMERA_LOADED: 'CAMERA_LOADED',
  CAMERA_IN_USE: 'CAMERA_IN_USE',
  INVALID_STATUS: 'INVALID_STATUS',
  // Mount management.
  MOUNT_NAME_IN_USE: 'MOUNT_NAME_IN_USE',
  MOUNT_IN_USE: 'MOUNT_IN_USE',
  FILM_STOCK_UNAVAILABLE: 'FILM_STOCK_UNAVAILABLE',
  FILM_ROLL_UNAVAILABLE: 'FILM_ROLL_UNAVAILABLE',
  LAB_UNAVAILABLE: 'LAB_UNAVAILABLE',
  // Account management.
  PASSWORD_ALREADY_SET: 'PASSWORD_ALREADY_SET',
  PASSWORD_REQUIRED: 'PASSWORD_REQUIRED',
  ADMIN_DELETE_BLOCKED: 'ADMIN_DELETE_BLOCKED',
  ACCOUNT_UNAVAILABLE: 'ACCOUNT_UNAVAILABLE',
  // A storage failure: the write may still have happened.
  GEAR_UNAVAILABLE: 'GEAR_UNAVAILABLE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
