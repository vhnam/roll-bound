import { FILM_FORMATS } from '@roll-bound/contracts';

import type { Camera } from '#/features/gear/cameras/queries';
// Camera list rules: the Lens column, the order of camera columns, the format filter.
import {
  compareBrandModel,
  formatFocalLength,
  formatMaxAperture,
  compareText,
  type OwnedGear,
} from '#/features/gear/common';

/** What a camera's lens is: a mount (named, or not listed) or a built-in lens. */
export function lensOf(camera: Camera) {
  const lens = camera.builtInLens;
  if (lens) {
    return {
      kind: 'builtIn',
      focal: formatFocalLength(lens),
      aperture: formatMaxAperture(lens),
    } as const;
  }
  return camera.mountId === null
    ? ({ kind: 'unknownMount' } as const)
    : ({ kind: 'mount', name: camera.mountName } as const);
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

// Mounts by name, then Unknown mount, then built-in lenses by focal length.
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
export const formatChoices = (
  items: Camera[],
  labels: Record<Camera['format'], string>
) =>
  FILM_FORMATS.filter((format) =>
    items.some((camera) => camera.format === format)
  ).map((format) => ({ value: format, label: labels[format] }));
