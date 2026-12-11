import { FILM_FORMATS, type FilmFormat } from '@roll-bound/contracts';

import { FILM_FORMAT_LABELS } from '#/features/gear/cameras/constants/cameras.constants';
import type { Camera } from '#/features/gear/cameras/queries';
// Camera list rules: the Lens column, the order of camera columns, the format filter.
import {
  compareBrandModel,
  compareText,
  formatFocalLength,
  formatMaxAperture,
  type OwnedGear,
} from '#/features/gear/common';
import { type Mount } from '#/features/gear/mounts';

/** "S mount", "Other mount" or "Built-in 40 mm f/1.7". */
export function lensLabel(camera: Camera) {
  if (camera.builtInLens) {
    const lens = camera.builtInLens;
    return `Built-in ${formatFocalLength(lens)} ${formatMaxAperture(lens)}`;
  }
  return camera.mountId === null
    ? 'Other mount'
    : `${camera.mountName ?? 'Unknown'} mount`;
}

/**
 * What search and short IDs read: the camera's own serial number and its built-in
 * lens's, so either finds it and two cameras differ by either (AC18, AC17).
 */
export const cameraInventoryFields = (camera: Camera): OwnedGear => ({
  ...camera,
  serialNumber:
    [camera.serialNumber, camera.builtInLens?.serialNumber]
      .filter(Boolean)
      .join(' ') || null,
});

// Ascending comparators; the table reverses them for descending order.
export const compareFormat = (left: Camera, right: Camera) =>
  FILM_FORMATS.indexOf(left.format) - FILM_FORMATS.indexOf(right.format) ||
  compareBrandModel(left, right);

// Mounts by name, then Other, then built-in lenses by focal length.
const lensGroup = (camera: Camera) =>
  camera.builtInLens ? 2 : camera.mountId === null ? 1 : 0;

export const compareLens = (left: Camera, right: Camera) =>
  lensGroup(left) - lensGroup(right) ||
  (left.builtInLens && right.builtInLens
    ? left.builtInLens.focalMinMm - right.builtInLens.focalMinMm ||
      left.builtInLens.focalMaxMm - right.builtInLens.focalMaxMm
    : compareText(left.mountName ?? '', right.mountName ?? '')) ||
  compareBrandModel(left, right);

/** The format filter's choices: only formats some camera has, in the format list's order. */
export const formatChoices = (items: Camera[]) =>
  FILM_FORMATS.filter((format) =>
    items.some((camera) => camera.format === format)
  ).map((format) => ({ value: format, label: FILM_FORMAT_LABELS[format] }));

/** The mounts a camera of `format` can have: none before a format is chosen (AC3). */
export function mountsForFormat(mounts: Mount[], format: FilmFormat | '') {
  if (format === '') return [];
  if (format === 'perBack' || format === 'other') return mounts;
  return mounts.filter((mount) => mount.formats.includes(format));
}

/** The error when the chosen mount doesn't fit the format; the mount is kept, never cleared. */
export function mountFormatError(
  mounts: Mount[] | undefined,
  mountId: string,
  format: FilmFormat | ''
) {
  const mount = mounts?.find((item) => item.id === mountId);
  if (!mount || format === '') return null;
  return mountsForFormat([mount], format).length > 0
    ? null
    : `${mount.name} is not used with ${FILM_FORMAT_LABELS[format]}. Choose another mount.`;
}
