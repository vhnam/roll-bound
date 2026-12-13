import type { FieldValues } from 'react-hook-form';
import { useController } from 'react-hook-form';

import { Checkbox } from '@roll-bound/ui/components/checkbox';
import {
  Field,
  FieldDescription,
  FieldLabel,
} from '@roll-bound/ui/components/field';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type CheckboxGroupFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string[], Output> & {
  label: string;
  options: readonly { value: string; label: string }[];
  description?: string;
};

/** A labeled group of checkboxes controlled by a string array. */
export function CheckboxGroupField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  options,
  description,
}: CheckboxGroupFieldProps<Values, Output>) {
  const { field } = useController({ control, name });
  const selected = field.value as string[];

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div
        role="group"
        aria-label={label}
        data-slot="checkbox-group"
        className="flex flex-wrap gap-x-5 gap-y-2"
      >
        {options.map((option) => (
          <label
            key={option.value}
            htmlFor={`${name}-${option.value}`}
            className="flex items-center gap-2 text-sm"
          >
            <Checkbox
              id={`${name}-${option.value}`}
              inputRef={field.ref}
              checked={selected.includes(option.value)}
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
    </Field>
  );
}
