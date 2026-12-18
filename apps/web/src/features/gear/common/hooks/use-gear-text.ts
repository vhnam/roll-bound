import { useTranslations } from 'next-intl';

import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

/** The sentences of an Add or Edit screen that a camera and a lens share. */
export function useGearText() {
  const translate = useTranslations('gear.form');
  const labels = useGearLabels();
  return {
    /** The help below “I no longer own this”; `saved` is the item an Edit screen started from. */
    ownershipHint: (saved?: Pick<GearItem, 'ownership'> | null) =>
      !saved
        ? translate('hintNew')
        : saved.ownership === 'owned'
          ? translate('hintOwned')
          : translate('hintPreviouslyOwned'),
    /** The message after an edit; it names the list when ownership moved the item. */
    savedMessage: (saved: GearItem, before: Pick<GearItem, 'ownership'>) =>
      saved.ownership === before.ownership
        ? translate('saved', { title: gearTitle(saved) })
        : translate('savedMoved', {
            title: gearTitle(saved),
            list: labels.ownership[saved.ownership],
          }),
  };
}
