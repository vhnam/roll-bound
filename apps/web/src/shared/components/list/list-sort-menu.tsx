import { IconArrowsSort, IconChevronDown } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';

export type ListSortOption<Value extends string = string> = {
  value: Value;
  label: string;
};

type ListSortMenuProps<Value extends string> = {
  options: readonly ListSortOption<Value>[];
  value: Value;
  direction: 'asc' | 'desc';
  onValueChange: (value: Value) => void;
  onDirectionChange: (direction: 'asc' | 'desc') => void;
  /** Puts "Sort by" above a full-width button, like the filters beside it. */
  stacked?: boolean;
};

/** The shared sort control for inventory lists. */
export function ListSortMenu<Value extends string>({
  options,
  value,
  direction,
  onValueChange,
  onDirectionChange,
  stacked = false,
}: ListSortMenuProps<Value>) {
  const translate = useTranslations('list');
  const label =
    options.find((option) => option.value === value)?.label ?? value;

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={stacked ? translate('sortByLabel', { label }) : undefined}
        render={
          <Button
            variant="ghost"
            className={stacked ? 'w-full justify-start' : undefined}
          />
        }
      >
        <IconArrowsSort aria-hidden data-icon="inline-start" />
        {stacked ? label : translate('sortLabel', { label })}
        <IconChevronDown aria-hidden data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(nextValue) => {
            const option = options.find((item) => item.value === nextValue);
            if (option) onValueChange(option.value);
          }}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={direction}
          onValueChange={(nextDirection) => {
            if (nextDirection === 'asc' || nextDirection === 'desc') {
              onDirectionChange(nextDirection);
            }
          }}
        >
          <DropdownMenuRadioItem value="asc">
            {translate('ascending')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="desc">
            {translate('descending')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  if (!stacked) return menu;
  return (
    <div className="flex flex-col">
      <span className="px-2.5 text-xs text-muted-foreground">
        {translate('sortBy')}
      </span>
      {menu}
    </div>
  );
}
