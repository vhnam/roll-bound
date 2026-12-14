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

export const LENS_TYPE_LABELS = {
  interchangeable: 'Interchangeable lens',
  fixed: 'Built-in lens',
} as const;
