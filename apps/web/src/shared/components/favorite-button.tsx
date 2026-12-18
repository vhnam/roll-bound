import { IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';

type FavoriteButtonProps = {
  /** The item's name, read as "Favorite, <name>". */
  name: string;
  /** The value to show: the new one while it saves. */
  favorite: boolean;
  /** The star is saving: it animates its new value. */
  isSaving: boolean;
  isDisabled?: boolean;
  onToggle: () => void;
};

/** A star that saves at once: shows the new value and keeps focus while it saves. */
export function FavoriteButton({
  name,
  favorite,
  isSaving,
  isDisabled,
  onToggle,
}: FavoriteButtonProps) {
  const translate = useTranslations('common');
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'size-11',
        favorite ? 'text-primary hover:text-primary' : 'text-muted-foreground'
      )}
      aria-label={translate('favoriteOf', { name })}
      aria-pressed={favorite}
      // Stays focusable while saving, so a keyboard user keeps their place.
      focusableWhenDisabled
      disabled={isDisabled}
      onClick={onToggle}
    >
      {favorite ? (
        <IconStarFilled
          className={cn(
            isSaving &&
              'motion-safe:animate-in motion-safe:duration-200 motion-safe:zoom-in-50'
          )}
        />
      ) : (
        <IconStar />
      )}
    </Button>
  );
}
