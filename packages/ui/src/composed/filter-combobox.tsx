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
import { useUiMessages } from '@roll-bound/ui/providers/ui-messages';

type Option = { value: string; label: string };

type FilterComboboxProps = {
  /** The button text. */
  triggerLabel: string;
  /** Shown above the button, so the button itself holds only the value. */
  label?: string;
  /** Heading of the popup, such as "Filter by mount". */
  title: string;
  /** Hint and name of the field that narrows the options. */
  searchLabel: string;
  options: Option[];
  value: string;
  onValueChange: (value: string) => void;
  /** Sizes the button; a long label is cut off, so the toolbar doesn't shift. */
  className?: string;
};

/** A filter button that opens a searchable list of choices. */
export function FilterCombobox({
  triggerLabel,
  label,
  title,
  searchLabel,
  options,
  value,
  onValueChange,
  className,
}: FilterComboboxProps) {
  const messages = useUiMessages();
  const combobox = (
    <Combobox
      items={options}
      value={options.find((option) => option.value === value) ?? null}
      onValueChange={(option) => option && onValueChange(option.value)}
    >
      <ComboboxTrigger
        aria-label={label ? `${label}: ${triggerLabel}` : triggerLabel}
        title={label ? `${label}: ${triggerLabel}` : triggerLabel}
        render={<Button variant="ghost" className={className} />}
      >
        <span className="truncate">{triggerLabel}</span>
      </ComboboxTrigger>
      <ComboboxContent align="end" aria-label={title} className="w-72">
        <div className="px-3 pt-3 text-sm font-medium">{title}</div>
        <ComboboxInput
          aria-label={searchLabel}
          placeholder={searchLabel}
          showTrigger={false}
        />
        <ComboboxEmpty>{messages.noMatches}</ComboboxEmpty>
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
  if (!label) return combobox;
  return (
    <div className="flex flex-col">
      <span className="px-2.5 text-xs text-muted-foreground">{label}</span>
      {combobox}
    </div>
  );
}
