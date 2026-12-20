'use client';

import { type ReactNode, type Ref, useState } from 'react';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@roll-bound/ui/components/combobox';
import { useUiMessages } from '@roll-bound/ui/providers/ui-messages';

export type SearchSelectOption = {
  value: string;
  label: string;
  /** What the open list shows, when more than the label. */
  content?: ReactNode;
  /** Optional heading for a consecutive group of choices. */
  group?: string;
  /** Offered whatever was typed, after the matches. */
  pinned?: boolean;
  /** Render a pinned action as a separate row below the choices. */
  action?: boolean;
};

type SearchSelectProps = {
  id?: string;
  options: readonly SearchSelectOption[];
  /** The chosen option's value. */
  value: string | null;
  onValueChange: (value: string) => void;
  /** Keeps the options that match what was typed, best first. Shows them all without it. */
  filter?: (
    options: readonly SearchSelectOption[],
    query: string
  ) => readonly SearchSelectOption[];
  placeholder?: string;
  /** Shown in the open list when nothing matches. */
  emptyText?: string;
  /** Shown when only pinned options are left by what was typed. */
  noMatchText?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  'aria-describedby'?: string;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
  onBlur?: () => void;
};

/** A field that shows its choices as you type, instead of a long list to scroll. */
export function SearchSelect({
  id,
  options,
  value,
  onValueChange,
  filter,
  placeholder,
  emptyText,
  noMatchText,
  disabled,
  required,
  invalid,
  'aria-describedby': ariaDescribedBy,
  className,
  inputRef,
  onBlur,
}: SearchSelectProps) {
  const { noMatches } = useUiMessages();
  const selected = options.find((option) => option.value === value) ?? null;
  // What was typed since the list opened. Empty shows every option, also after a choice.
  const [query, setQuery] = useState('');
  const matches = filter && query ? filter(options, query) : options;
  const shown = [
    ...matches,
    ...options.filter((option) => option.pinned && !matches.includes(option)),
  ];

  return (
    <Combobox
      items={options}
      filteredItems={shown}
      value={selected}
      itemToStringLabel={(option: SearchSelectOption) => option.label}
      isItemEqualToValue={(
        item: SearchSelectOption,
        chosen: SearchSelectOption
      ) => item.value === chosen.value}
      disabled={disabled}
      onValueChange={(option: SearchSelectOption | null) => {
        if (option) onValueChange(option.value);
      }}
      onInputValueChange={(text, details) => {
        // Only typing narrows the list; choosing fills the input with the label.
        setQuery(details.reason === 'input-change' ? text : '');
      }}
      onOpenChange={(open) => {
        if (!open) setQuery('');
      }}
    >
      <ComboboxInput
        id={id}
        ref={inputRef}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-describedby={ariaDescribedBy}
        aria-required={required}
        disabled={disabled}
        onBlur={onBlur}
        className={className}
      />
      <ComboboxContent>
        <ComboboxEmpty>{emptyText ?? noMatches}</ComboboxEmpty>
        {noMatchText && query && matches.every((option) => option.pinned) && (
          <p role="status" className="p-2 text-xs text-muted-foreground">
            {noMatchText}
          </p>
        )}
        <ComboboxList>
          {(option: SearchSelectOption) => (
            <ComboboxItem
              key={option.value}
              value={option}
              className={
                option.action
                  ? 'group/action border-t border-border p-2 data-highlighted:bg-transparent'
                  : undefined
              }
            >
              <span className="flex min-w-0 flex-1 flex-col items-start">
                {option.group &&
                  shown.find((item) => item.group === option.group) ===
                    option && (
                    <span className="text-xs font-medium text-muted-foreground">
                      {option.group}
                    </span>
                  )}
                {option.content ?? option.label}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
