import { IconDots } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';

import type { GearList } from '#/features/gear/common/hooks/use-gear-list';
import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

type GearRowMenuProps<Item extends GearItem> = {
  item: Item;
  list: GearList<Item>;
};

/** A row's menu: Edit, Mark as no longer owned or Restore, and Delete. */
export function GearRowMenu<Item extends GearItem>({
  item,
  list,
}: GearRowMenuProps<Item>) {
  const translate = useTranslations('gear.rowMenu');
  const isOff = list.pending.has(item.id) || !!list.rowNote(item)?.isBlocked;
  const isUnreadable = !!list.rowNote(item)?.isBlocked;
  return (
    <DropdownMenu>
      {/* Not disabled while a change saves: that would drop keyboard focus. The changing items are disabled instead. */}
      <DropdownMenuTrigger
        disabled={isUnreadable}
        render={
          <Button
            variant="ghost"
            size="icon"
            disabled={isUnreadable}
            className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
            aria-label={translate('actionsFor', { title: gearTitle(item) })}
          />
        }
      >
        <IconDots />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-30">
        <DropdownMenuItem onClick={() => list.editItem(item.id)}>
          {translate('edit')}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={isOff}
          onClick={() => list.changeOwnership(item)}
        >
          {item.ownership === 'owned'
            ? translate('markNoLongerOwned')
            : translate('restore')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={isOff}
          onClick={() => list.deletion.open(item)}
        >
          {translate('delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
