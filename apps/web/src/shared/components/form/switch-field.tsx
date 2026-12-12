import type { ReactNode } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

import {
  Field,
  FieldDescription,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Switch } from '@roll-bound/ui/components/switch';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type SwitchFieldProps<Values extends FieldValues, Output> = FieldControlProps<
  Values,
  boolean,
  Output
> & {
  label: string;
  description?: ReactNode;
  className?: string;
  onValueChange?: () => void;
};

/** A switch after its label, controlled by React Hook Form. */
export function SwitchField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  description,
  className,
  onValueChange,
}: SwitchFieldProps<Values, Output>) {
  const { field } = useController({ control, name });

  return (
    <Field orientation="horizontal" className={className}>
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor={name}>{label}</FieldLabel>
        {description && <FieldDescription>{description}</FieldDescription>}
        <FieldNote name={name} />
      </div>
      <Switch
        id={name}
        inputRef={field.ref}
        checked={field.value}
        onCheckedChange={(checked) => {
          field.onChange(checked);
          onValueChange?.();
        }}
      />
    </Field>
  );
}
