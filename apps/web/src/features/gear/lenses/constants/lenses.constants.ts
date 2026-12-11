// The mount select's and filter's value for Unknown mount; the lens saves it as a null mount.
export const UNKNOWN_MOUNT = 'unknown';

export const LENSES_PATH = '/gear/lenses';

// Element IDs the list moves focus to after a row leaves it.
export const OWNERSHIP_FILTER_ID = 'lens-ownership-filter';
export const ADD_LENS_ID = 'add-lens';
export const lensNameId = (id: string) => `lens-name-${id}`;

export const NEW_LENS_PATH = `${LENSES_PATH}/new`;
export const lensDetailsPath = (id: string) =>
  `${LENSES_PATH}/${encodeURIComponent(id)}`;
export const lensEditPath = (id: string) => `${lensDetailsPath(id)}/edit`;
