import { compareBrandModel, compareText } from '#/features/gear/common';
// Lens list rules: mount labels, the order of lens columns, the mount filter.
import type { Lens } from '#/features/gear/lenses/queries';
import { type Mount } from '#/features/gear/mounts';

type Mounted = Pick<Lens, 'mountId' | 'mountName'>;

/** `unknown` is the translated "Unknown mount". */
export const mountLabel = (lens: Mounted, unknown = 'Unknown mount') =>
  lens.mountId === null ? unknown : (lens.mountName ?? unknown);

// Ascending comparators; the table reverses them for descending order.
export const compareFocalLength = (left: Lens, right: Lens) =>
  left.focalMinMm - right.focalMinMm ||
  left.focalMaxMm - right.focalMaxMm ||
  compareBrandModel(left, right);

export const compareMaxAperture = (left: Lens, right: Lens) =>
  left.maxApertureWide - right.maxApertureWide ||
  (left.maxApertureTele ?? left.maxApertureWide) -
    (right.maxApertureTele ?? right.maxApertureWide) ||
  compareBrandModel(left, right);

export const compareMount = (left: Lens, right: Lens) =>
  Number(left.mountId === null) - Number(right.mountId === null) ||
  compareText(mountLabel(left), mountLabel(right)) ||
  compareBrandModel(left, right);

/**
 * The mount filter's choices: only mounts some lens has, in the mount list's
 * order (retired ones included), then Other. `otherValue` is the choice for Other.
 */
export function mountChoices(
  items: Mounted[],
  mounts: Mount[] | undefined,
  otherValue: string,
  unknownLabel = 'Unknown mount'
) {
  const position = new Map(mounts?.map((mount, index) => [mount.id, index]));
  const choices = new Map<string, Mounted>();
  for (const item of items) {
    const value = item.mountId ?? otherValue;
    if (!choices.has(value)) choices.set(value, item);
  }
  return [...choices.entries()]
    .sort(
      ([, left], [, right]) =>
        Number(left.mountId === null) - Number(right.mountId === null) ||
        (position.get(left.mountId ?? '') ?? Infinity) -
          (position.get(right.mountId ?? '') ?? Infinity) ||
        compareText(
          mountLabel(left, unknownLabel),
          mountLabel(right, unknownLabel)
        )
    )
    .map(([value, item]) => ({ value, label: mountLabel(item, unknownLabel) }));
}
