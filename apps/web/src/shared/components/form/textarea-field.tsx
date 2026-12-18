import type { ComponentProps, ReactNode } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Textarea } from '@roll-bound/ui/components/textarea';

import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type TextareaFieldProps<Values extends FieldValues, Output> = FieldControlProps<
  Values,
  string,
  Output
> &
  Omit<ComponentProps<typeof Textarea>, 'name' | 'value' | 'defaultValue'> & {
    label: string;
    description?: ReactNode;
  };

/** A labeled plain-text area controlled by React Hook Form. */
export function TextareaField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  description,
  ...props
}: TextareaFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = fieldMessage(fieldState.error?.message);

  return (
    <Field data-invalid={!!message}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Textarea
        id={name}
        aria-invalid={!!message}
        {...props}
        aria-describedby={
          [description && `${name}-hint`, message && `${name}-error`]
            .filter(Boolean)
            .join(' ') || undefined
        }
        name={name}
        ref={field.ref}
        value={field.value}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
      {description && (
        <FieldDescription id={`${name}-hint`}>{description}</FieldDescription>
      )}
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
