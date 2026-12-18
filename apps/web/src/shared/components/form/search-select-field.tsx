import type { ReactNode } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import {
  SearchSelect,
  type SearchSelectOption,
} from '@roll-bound/ui/composed/search-select';

import { useFieldMessage } from '#/shared/hooks/use-field-message';
import { rankOptions } from '#/shared/lib/rank-options';

import { FieldNote, useFieldNotes } from './field-note';
import type { FieldControlProps } from './field-props';

export type SearchOption = SearchSelectOption & {
  /** Searched after the label, such as a description. */
  detail?: string;
  /** Performs an action without changing the field value. */
  onSelect?: () => void;
};

type SearchSelectFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string, Output> & {
  label: string;
  options: readonly SearchOption[];
  placeholder?: string;
  description?: ReactNode;
  descriptionClassName?: string;
  /** Replaces the form's own error. */
  error?: string;
  disabled?: boolean;
  required?: boolean;
  noMatchText?: string;
  /** For the input. */
  className?: string;
  /** Called after the form holds the new value. */
  onValueChange?: () => void;
};

/** A labeled select with instant search, controlled by React Hook Form. */
export function SearchSelectField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  options,
  placeholder,
  description,
  descriptionClassName,
  error,
  disabled,
  required,
  noMatchText,
  className,
  onValueChange,
}: SearchSelectFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = error ?? fieldMessage(fieldState.error?.message);
  const fieldNotes = useFieldNotes();

  return (
    <Field data-invalid={!!message}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <SearchSelect
        id={name}
        inputRef={field.ref}
        options={options}
        value={field.value || null}
        // Matches by label first, so the detail comes from the option.
        filter={(all, query) =>
          rankOptions(
            (all as readonly SearchOption[]).filter((option) => !option.pinned),
            query
          ).sort((left, right) => {
            const groupOrder = [...new Set(all.map((option) => option.group))];
            return (
              groupOrder.indexOf(left.group) - groupOrder.indexOf(right.group)
            );
          })
        }
        placeholder={placeholder}
        noMatchText={noMatchText}
        disabled={disabled}
        required={required}
        invalid={!!message}
        aria-describedby={
          [
            description ? `${name}Hint` : undefined,
            fieldNotes[name] ? `${name}-note` : undefined,
            message ? `${name}-error` : undefined,
          ]
            .filter(Boolean)
            .join(' ') || undefined
        }
        className={className}
        onBlur={field.onBlur}
        onValueChange={(value) => {
          const option = options.find((item) => item.value === value);
          if (option?.onSelect) {
            option.onSelect();
            return;
          }
          field.onChange(value);
          onValueChange?.();
        }}
      />
      {description && (
        <FieldDescription id={`${name}Hint`} className={descriptionClassName}>
          {description}
        </FieldDescription>
      )}
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
