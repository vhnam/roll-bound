import type { FilmFormat } from '@roll-bound/contracts';

// The mount select's value for Unknown mount; the camera saves it as a null mount.
export const UNKNOWN_MOUNT = 'unknown';

export const CAMERAS_PATH = '/gear/cameras';

// Element IDs the list moves focus to after a row leaves it.
export const OWNERSHIP_FILTER_ID = 'camera-ownership-filter';
export const ADD_CAMERA_ID = 'add-camera';
export const cameraNameId = (id: string) => `camera-name-${id}`;

export const NEW_CAMERA_PATH = `${CAMERAS_PATH}/new`;
export const cameraDetailsPath = (id: string) =>
  `${CAMERAS_PATH}/${encodeURIComponent(id)}`;
export const cameraEditPath = (id: string) => `${cameraDetailsPath(id)}/edit`;

// In the contract's order, which is also the order of the format filter and column.
export const FILM_FORMAT_LABELS: Record<FilmFormat, string> = {
  '35mm': '35mm',
  '120': '120',
  '110': '110',
  '127': '127',
  sheet: 'Sheet film',
  perBack: 'Depends on the film back',
  other: 'Other',
};

export const LENS_TYPE_LABELS = {
  interchangeable: 'Interchangeable lens',
  fixed: 'Built-in lens',
} as const;
