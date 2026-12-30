import { useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import { useController } from 'react-hook-form';

import { Checkbox } from '@roll-bound/ui/components/checkbox';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type CheckboxGroupFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string[], Output> & {
  label: string;
  options: readonly { value: string; label: string }[];
  description?: string;
  /**
   * For a list that can grow long: a search box over a scrolling list, one
   * choice a row.
   */
  search?: {
    label: string;
    selected: (count: number) => string;
    empty: string;
  };
};

/** A labeled group of checkboxes controlled by a string array. */
export function CheckboxGroupField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  options,
  description,
  search,
}: CheckboxGroupFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = fieldMessage(fieldState.error?.message);
  const selected = field.value as string[];
  const [query, setQuery] = useState('');
  // A choice hidden by the search stays chosen.
  const term = query.trim().toLocaleLowerCase();
  const shown = options.filter((option) =>
    option.label.toLocaleLowerCase().includes(term)
  );

  return (
    <Field data-invalid={!!message}>
      <FieldLabel>{label}</FieldLabel>
      {search && (
        <>
          <p className="text-xs text-muted-foreground">
            {search.selected(selected.length)}
          </p>
          <Input
            type="search"
            aria-label={search.label}
            placeholder={search.label}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // Enter in the search box must not save the form.
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
            }}
          />
          {shown.length === 0 && (
            <p className="text-xs text-muted-foreground">{search.empty}</p>
          )}
        </>
      )}
      <div
        role="group"
        aria-label={label}
        aria-describedby={message ? `${name}-error` : undefined}
        data-slot="checkbox-group"
        className={
          search
            ? 'flex max-h-56 flex-col gap-2 overflow-y-auto border border-input p-2.5'
            : 'flex flex-wrap gap-x-5 gap-y-2'
        }
      >
        {shown.map((option) => (
          <label
            key={option.value}
            htmlFor={`${name}-${option.value}`}
            className="flex items-center gap-2 text-sm"
          >
            <Checkbox
              id={`${name}-${option.value}`}
              inputRef={field.ref}
              checked={selected.includes(option.value)}
              aria-invalid={!!message}
              onBlur={field.onBlur}
              onCheckedChange={(checked) => {
                field.onChange(
                  checked === true
                    ? [...selected, option.value]
                    : selected.filter((value) => value !== option.value)
                );
              }}
            />
            {option.label}
          </label>
        ))}
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
