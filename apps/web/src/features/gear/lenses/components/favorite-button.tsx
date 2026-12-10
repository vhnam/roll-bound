import { IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from 'cn';

import { gearTitle } from '@/features/gear/common';
import type { Lens } from '@/features/gear/lenses/queries';
import { Button } from '@roll-bound/ui/components/button';

type FavoriteButtonProps = {
  lens: Lens;
  /** The field this lens is saving, if any. */
  pending: 'favorite' | 'ownership' | undefined;
  onToggle: () => void;
};

/** The star of a lens: shows the new value at once and keeps focus while it saves. */
export function FavoriteButton({
  lens,
  pending,
  onToggle,
}: FavoriteButtonProps) {
  // Shows the new value while it saves; a failed save puts the saved one back.
  const favorite = pending === 'favorite' ? !lens.favorite : lens.favorite;

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'size-11',
        favorite ? 'text-primary hover:text-primary' : 'text-muted-foreground'
      )}
      aria-label={`Favorite, ${gearTitle(lens)}`}
      aria-pressed={favorite}
      // Stays focusable while saving, so a keyboard user keeps their place.
      focusableWhenDisabled
      disabled={pending !== undefined}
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
