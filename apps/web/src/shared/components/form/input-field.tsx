import type { ComponentProps, ComponentType, ReactNode } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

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

type InputFieldProps<Values extends FieldValues, Output> = FieldControlProps<
  Values,
  string,
  Output
> &
  Omit<ComponentProps<typeof Input>, 'name' | 'value' | 'defaultValue'> & {
    label: string;
    /** Beside the label, such as a badge. */
    labelAside?: ReactNode;
    description?: ReactNode;
    /** Replaces the form's own error. */
    error?: string;
    /** Below the description, such as how the text was read. */
    children?: ReactNode;
    /** An input with its own control, such as PasswordInput. */
    as?: ComponentType<ComponentProps<typeof Input>>;
  };

/** A labeled text input controlled by React Hook Form. */
export function InputField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  labelAside,
  description,
  error,
  children,
  as: Component = Input,
  onChange,
  onBlur,
  ...props
}: InputFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = error ?? fieldMessage(fieldState.error?.message);
  const fieldLabel = <FieldLabel htmlFor={name}>{label}</FieldLabel>;

  return (
    <Field data-invalid={!!message}>
      {labelAside ? (
        <div className="flex items-baseline justify-between gap-2">
          {fieldLabel}
          {labelAside}
        </div>
      ) : (
        fieldLabel
      )}
      <Component
        id={name}
        aria-invalid={!!message}
        {...props}
        aria-describedby={
          [props['aria-describedby'], message && `${name}-error`]
            .filter(Boolean)
            .join(' ') || undefined
        }
        name={name}
        ref={field.ref}
        value={field.value}
        onChange={(event) => {
          field.onChange(event);
          onChange?.(event);
        }}
        onBlur={(event) => {
          field.onBlur();
          onBlur?.(event);
        }}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      {children}
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
