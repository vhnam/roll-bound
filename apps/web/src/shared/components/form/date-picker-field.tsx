import type { ComponentProps } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

import { Field, FieldError, FieldLabel } from '@roll-bound/ui/components/field';
import { DatePicker } from '@roll-bound/ui/composed/date-picker';

import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type DatePickerFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string, Output> & {
  label: string;
  maxDate?: ComponentProps<typeof DatePicker>['maxDate'];
  onValueChange?: () => void;
};

/** A labeled date picker controlled by React Hook Form. */
export function DatePickerField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  maxDate,
  onValueChange,
}: DatePickerFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = fieldMessage(fieldState.error?.message);

  return (
    <Field data-invalid={!!message}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <DatePicker
        id={name}
        buttonRef={field.ref}
        value={field.value}
        maxDate={maxDate}
        isInvalid={!!message}
        errorId={message ? `${name}-error` : undefined}
        onChange={(value) => {
          field.onChange(value);
          onValueChange?.();
        }}
      />
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
