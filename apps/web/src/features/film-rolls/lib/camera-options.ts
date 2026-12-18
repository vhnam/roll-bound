import {
  type Camera,
  cameraAccepts,
  type FilmRoll,
} from '@roll-bound/contracts';

/** The words of a camera's note, in the person's language. */
export type CameraOptionText = {
  incompatible: string;
  previouslyOwned: string;
  hasLoaded: (title: string) => string;
  /** The camera's name, then its note. */
  withNote: (name: string, note: string) => string;
};

/**
 * The cameras for a loading record, usable ones first. A record of the past
 * (`closed`) may name a camera that is loaded now or no longer owned.
 */
export function cameraOptions(
  cameras: Camera[],
  rolls: FilmRoll[],
  format: string,
  text: CameraOptionText,
  { closed = false, rollId }: { closed?: boolean; rollId?: string } = {}
) {
  return cameras
    .map((camera) => {
      const loaded = rolls.find(
        (item) =>
          item.id !== rollId &&
          item.loading?.cameraId === camera.id &&
          item.loading.open
      );
      const previous = camera.ownership !== 'owned';
      const reason =
        format && !cameraAccepts(camera.format, format)
          ? text.incompatible
          : closed
            ? ''
            : previous
              ? text.previouslyOwned
              : loaded
                ? text.hasLoaded(`${loaded.stock.brand} ${loaded.stock.name}`)
                : '';
      const note = reason || (previous ? text.previouslyOwned : '');
      return {
        value: camera.id,
        label: note
          ? text.withNote(
              camera.nickname ?? `${camera.brand} ${camera.model}`,
              note
            )
          : (camera.nickname ?? `${camera.brand} ${camera.model}`),
        disabled: !!reason,
        favorite: camera.favorite,
      };
    })
    .sort(
      (first, second) =>
        Number(first.disabled) - Number(second.disabled) ||
        Number(second.favorite) - Number(first.favorite)
    );
}
