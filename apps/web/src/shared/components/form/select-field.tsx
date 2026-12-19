import type { ReactNode } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';

import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FieldNote, useFieldNotes } from './field-note';
import type { FieldControlProps } from './field-props';

export type SelectOption = {
  /** null clears the value, such as "Not recorded". */
  value: string | null;
  label: string;
  /** What the open list shows, when more than the label. */
  content?: ReactNode;
  /** Only names the value in the trigger; not offered in the list. */
  hidden?: boolean;
  disabled?: boolean;
  /** Performs an action without changing the field value. */
  onSelect?: () => void;
};

type SelectFieldProps<Values extends FieldValues, Output> = FieldControlProps<
  Values,
  string,
  Output
> & {
  label: string;
  options: readonly SelectOption[];
  placeholder?: string;
  description?: ReactNode;
  descriptionClassName?: string;
  /** Replaces the form's own error. */
  error?: string;
  disabled?: boolean;
  required?: boolean;
  /** For the trigger. */
  className?: string;
  itemClassName?: string;
  /** Called after the form holds the new value. */
  onValueChange?: () => void;
};

/** A labeled select controlled by React Hook Form. */
export function SelectField<Values extends FieldValues, Output>({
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
  className,
  itemClassName,
  onValueChange,
}: SelectFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = error ?? fieldMessage(fieldState.error?.message);
  const fieldNotes = useFieldNotes();
  // The trigger's labels by value; a null value shows the placeholder.
  const items = Object.fromEntries(
    options.flatMap((option) =>
      option.value === null ? [] : [[option.value, option.label]]
    )
  );

  return (
    <Field data-invalid={!!message}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Select
        items={items}
        value={field.value || null}
        disabled={disabled}
        onValueChange={(value) => {
          const option = options.find((item) => item.value === value);
          if (option?.onSelect) {
            option.onSelect();
            return;
          }
          field.onChange(value ?? '');
          onValueChange?.();
        }}
      >
        <SelectTrigger
          id={name}
          ref={field.ref}
          className={className ?? 'w-full'}
          aria-invalid={!!message}
          aria-required={required}
          aria-describedby={
            [
              description ? `${name}Hint` : undefined,
              fieldNotes[name] ? `${name}-note` : undefined,
              message ? `${name}-error` : undefined,
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onBlur={field.onBlur}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options
            .filter((option) => !option.hidden)
            .map((option) => (
              <SelectItem
                key={option.value ?? ''}
                value={option.value}
                disabled={option.disabled}
                className={itemClassName}
              >
                {option.content ?? option.label}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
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

/** Options from the values and their labels. */
export const selectOptions = <Value extends string>(
  values: readonly Value[],
  labels: Record<Value, string>
): SelectOption[] => values.map((value) => ({ value, label: labels[value] }));
