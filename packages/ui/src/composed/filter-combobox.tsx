'use client';

import { Combobox } from '@base-ui/react/combobox';
import { IconCheck, IconChevronDown, IconSearch } from '@tabler/icons-react';

import { Button } from '@roll-bound/ui/components/button';

type Option = { value: string; label: string };

type FilterComboboxProps = {
  /** The button text. */
  triggerLabel: string;
  /** Heading of the popup, such as "Filter by mount". */
  title: string;
  /** Hint and name of the field that narrows the options. */
  searchLabel: string;
  options: Option[];
  value: string;
  onValueChange: (value: string) => void;
};

/** A filter button that opens a searchable list of choices. */
export function FilterCombobox({
  triggerLabel,
  title,
  searchLabel,
  options,
  value,
  onValueChange,
}: FilterComboboxProps) {
  return (
    <Combobox.Root
      items={options}
      value={options.find((option) => option.value === value) ?? null}
      onValueChange={(option) => option && onValueChange(option.value)}
    >
      <Combobox.Trigger
        aria-label={triggerLabel}
        render={<Button variant="ghost" />}
      >
        {triggerLabel}
        <IconChevronDown aria-hidden data-icon="inline-end" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner
          align="end"
          sideOffset={4}
          className="isolate z-50"
        >
          <Combobox.Popup
            aria-label={title}
            className="w-72 origin-(--transform-origin) bg-popover text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden"
          >
            <div className="px-3 pt-3 text-sm font-medium">{title}</div>
            <div className="m-2 flex items-center gap-2 border px-2 focus-within:ring-1 focus-within:ring-ring">
              <IconSearch
                aria-hidden
                className="size-4 text-muted-foreground"
              />
              <Combobox.Input
                aria-label={searchLabel}
                placeholder={searchLabel}
                className="h-8 w-full bg-transparent outline-none"
              />
            </div>
            <Combobox.Empty className="px-3 pb-3 text-muted-foreground empty:p-0">
              No matches
            </Combobox.Empty>
            <Combobox.List className="max-h-72 overflow-y-auto border-t empty:border-0">
              {(option: Option) => (
                <Combobox.Item
                  key={option.value}
                  value={option}
                  className="flex cursor-default items-center gap-2 border-b px-3 py-2 outline-none last:border-b-0 data-highlighted:bg-muted"
                >
                  <span className="size-4">
                    <Combobox.ItemIndicator>
                      <IconCheck aria-hidden className="size-4" />
                    </Combobox.ItemIndicator>
                  </span>
                  {option.label}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
