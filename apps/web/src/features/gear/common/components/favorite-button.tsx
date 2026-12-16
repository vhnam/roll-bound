import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

import { FavoriteButton as Star } from '#/shared/components/favorite-button';

type FavoriteButtonProps = {
  item: GearItem;
  /** The field this item is saving, if any. */
  pending: 'favorite' | 'ownership' | undefined;
  onToggle: () => void;
  isBlocked?: boolean;
};

/** The star of a camera or lens. */
export function FavoriteButton({
  item,
  pending,
  onToggle,
  isBlocked,
}: FavoriteButtonProps) {
  return (
    <Star
      name={gearTitle(item)}
      // Shows the new value while it saves; a failed save puts the saved one back.
      favorite={pending === 'favorite' ? !item.favorite : item.favorite}
      isSaving={pending === 'favorite'}
      isDisabled={pending !== undefined || isBlocked}
      onToggle={onToggle}
    />
  );
}
