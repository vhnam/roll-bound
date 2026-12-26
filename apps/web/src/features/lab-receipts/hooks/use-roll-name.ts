import { useTranslations } from 'next-intl';

import type { FilmRoll } from '@roll-bound/contracts';

import { useLabels } from '#/shared/hooks/use-labels';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

/** A roll's title, Roll ID and exposure capacity, so that like rolls can be told apart. */
export function useRollName() {
  const translate = useTranslations('labReceipts');
  const labels = useLabels();
  return (roll: FilmRoll) => {
    const values = {
      title: filmRollTitle(roll, labels),
      rollId: roll.shortId,
    };
    return roll.exposureCapacity === null
      ? translate('rollName', values)
      : translate('rollNameWithCapacity', {
          ...values,
          capacity: roll.exposureCapacity,
        });
  };
}

/** The named rolls that are in the list, in the order named, as choices. */
export function useRollOptions(rolls: FilmRoll[] | undefined) {
  const rollName = useRollName();
  return (ids: string[]) =>
    ids.flatMap((id) => {
      const roll = rolls?.find((item) => item.id === id);
      return roll ? [{ value: id, label: rollName(roll) }] : [];
    });
}
