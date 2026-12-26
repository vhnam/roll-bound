import { type FieldValues, useController } from 'react-hook-form';

import { Button } from '@roll-bound/ui/components/button';
import { Field, FieldError, FieldLabel } from '@roll-bound/ui/components/field';
import {
  SearchSelect,
  type SearchSelectOption,
} from '@roll-bound/ui/composed/search-select';

import { useFieldMessage } from '#/shared/hooks/use-field-message';
import { rankOptions } from '#/shared/lib/rank-options';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type SearchListFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string[], Output> & {
  label: string;
  /** Every choice; the chosen ones are listed below the search. */
  options: readonly SearchSelectOption[];
  max: number;
  placeholder?: string;
  noMatchText?: string;
  listLabel: string;
  removeText: string;
  removeLabel: (option: string) => string;
  /** Called after the form holds the new value. */
  onValueChange?: () => void;
  onRemove?: (value: string) => void;
};

/** A search that adds to a list, controlled by React Hook Form. */
export function SearchListField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  options,
  max,
  placeholder,
  noMatchText,
  listLabel,
  removeText,
  removeLabel,
  onValueChange,
  onRemove,
}: SearchListFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = fieldMessage(fieldState.error?.message);
  const selected = field.value as string[];
  const chosen = selected.flatMap(
    (value) => options.find((option) => option.value === value) ?? []
  );

  return (
    <Field data-invalid={!!message}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <SearchSelect
        id={name}
        inputRef={field.ref}
        options={options.filter((option) => !selected.includes(option.value))}
        value={null}
        filter={rankOptions}
        placeholder={placeholder}
        noMatchText={noMatchText}
        disabled={selected.length >= max}
        invalid={!!message}
        aria-describedby={message ? `${name}-error` : undefined}
        onBlur={field.onBlur}
        onValueChange={(value) => {
          field.onChange([...selected, value]);
          onValueChange?.();
        }}
      />
      {chosen.length > 0 && (
        <ul aria-label={listLabel} className="border">
          {chosen.map((option) => (
            <li
              key={option.value}
              className="flex items-center justify-between gap-3 px-3 py-1 even:bg-muted/50"
            >
              <span>{option.label}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={removeLabel(option.label)}
                onClick={() => {
                  field.onChange(
                    selected.filter((value) => value !== option.value)
                  );
                  onRemove?.(option.value);
                  onValueChange?.();
                }}
              >
                {removeText}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
