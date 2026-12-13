import { IconArrowsSort, IconChevronDown } from '@tabler/icons-react';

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
};

/** The shared sort control for inventory lists. */
export function ListSortMenu<Value extends string>({
  options,
  value,
  direction,
  onValueChange,
  onDirectionChange,
}: ListSortMenuProps<Value>) {
  const label =
    options.find((option) => option.value === value)?.label ?? value;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" />}>
        <IconArrowsSort aria-hidden data-icon="inline-start" />
        Sort: {label}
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
          <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="desc">Descending</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
