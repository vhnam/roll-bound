import type { Camera, Lens } from '@roll-bound/contracts';

/** The words of a lens's note, in the person's language. */
export type LensOptionText = {
  /** The lens's name, then "same mount". */
  sameMount: (name: string) => string;
};

/**
 * The owned lenses for a roll in an interchangeable camera: the same mount first,
 * then favorites. Other mounts are listed on request, or when the camera's mount
 * is unknown. Unknown mount matches nothing. Chosen lenses stay listed. A
 * correction of a closed record also lists previously owned lenses.
 */
export function lensOptions(
  lenses: Lens[],
  camera: Camera,
  showOtherMounts: boolean,
  text: LensOptionText,
  selectedIds: readonly string[] = [],
  includePreviouslyOwned = false
) {
  const isSameMount = (lens: Lens) =>
    camera.mountId !== null && lens.mountId === camera.mountId;
  const owned = lenses.filter(
    (lens) => includePreviouslyOwned || lens.ownership === 'owned'
  );
  const matches = owned.filter(isSameMount).length;
  const options = owned
    .filter(
      (lens) =>
        showOtherMounts ||
        camera.mountId === null ||
        isSameMount(lens) ||
        selectedIds.includes(lens.id)
    )
    // The api lists lenses by brand, model and ID, which breaks the ties.
    .sort(
      (first, second) =>
        Number(isSameMount(second)) - Number(isSameMount(first)) ||
        Number(second.favorite) - Number(first.favorite)
    )
    .map((lens) => ({
      value: lens.id,
      label: isSameMount(lens)
        ? text.sameMount(lens.nickname ?? `${lens.brand} ${lens.model}`)
        : (lens.nickname ?? `${lens.brand} ${lens.model}`),
    }));
  return { options, matches, others: owned.length - matches };
}
