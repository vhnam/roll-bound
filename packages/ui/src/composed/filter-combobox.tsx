'use client';

import { Button } from '@roll-bound/ui/components/button';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@roll-bound/ui/components/combobox';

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
    <Combobox
      items={options}
      value={options.find((option) => option.value === value) ?? null}
      onValueChange={(option) => option && onValueChange(option.value)}
    >
      <ComboboxTrigger
        aria-label={triggerLabel}
        render={<Button variant="ghost" />}
      >
        {triggerLabel}
      </ComboboxTrigger>
      <ComboboxContent align="end" aria-label={title} className="w-72">
        <div className="px-3 pt-3 text-sm font-medium">{title}</div>
        <ComboboxInput
          aria-label={searchLabel}
          placeholder={searchLabel}
          showTrigger={false}
        />
        <ComboboxEmpty>No matches</ComboboxEmpty>
        <ComboboxList>
          {(option: Option) => (
            <ComboboxItem key={option.value} value={option}>
              {option.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
