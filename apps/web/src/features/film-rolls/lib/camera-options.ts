import {
  type Camera,
  cameraAccepts,
  type FilmRoll,
} from '@roll-bound/contracts';

/**
 * The cameras for a loading record, usable ones first. A record of the past
 * (`closed`) may name a camera that is loaded now or no longer owned.
 */
export function cameraOptions(
  cameras: Camera[],
  rolls: FilmRoll[],
  format: string,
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
          ? 'Incompatible format'
          : closed
            ? ''
            : previous
              ? 'Previously owned'
              : loaded
                ? `Has ${loaded.stock.brand} ${loaded.stock.name} loaded`
                : '';
      const note = reason || (previous ? 'Previously owned' : '');
      return {
        value: camera.id,
        label: `${camera.nickname ?? `${camera.brand} ${camera.model}`}${note ? ` — ${note}` : ''}`,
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
