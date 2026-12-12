import { IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from 'cn';

import { Button } from '@roll-bound/ui/components/button';

import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

type FavoriteButtonProps = {
  item: GearItem;
  /** The field this item is saving, if any. */
  pending: 'favorite' | 'ownership' | undefined;
  onToggle: () => void;
  isBlocked?: boolean;
};

/** The star of a camera or lens: shows the new value at once and keeps focus while it saves. */
export function FavoriteButton({
  item,
  pending,
  onToggle,
  isBlocked,
}: FavoriteButtonProps) {
  // Shows the new value while it saves; a failed save puts the saved one back.
  const favorite = pending === 'favorite' ? !item.favorite : item.favorite;

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'size-11',
        favorite ? 'text-primary hover:text-primary' : 'text-muted-foreground'
      )}
      aria-label={`Favorite, ${gearTitle(item)}`}
      aria-pressed={favorite}
      // Stays focusable while saving, so a keyboard user keeps their place.
      focusableWhenDisabled
      disabled={pending !== undefined || isBlocked}
      onClick={onToggle}
    >
      {favorite ? (
        <IconStarFilled
          className={cn(
            pending === 'favorite' &&
              'motion-safe:animate-in motion-safe:duration-200 motion-safe:zoom-in-50'
          )}
        />
      ) : (
        <IconStar />
      )}
    </Button>
  );
}
