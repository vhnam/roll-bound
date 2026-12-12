import { type FieldValues, useController } from 'react-hook-form';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type CheckboxFieldProps<Values extends FieldValues, Output> = FieldControlProps<
  Values,
  boolean,
  Output
> & {
  label: string;
  onValueChange?: () => void;
};

/** A checkbox with its label, controlled by React Hook Form. */
export function CheckboxField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  onValueChange,
}: CheckboxFieldProps<Values, Output>) {
  const { field } = useController({ control, name });

  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          name={name}
          ref={field.ref}
          checked={field.value}
          onBlur={field.onBlur}
          onChange={(event) => {
            field.onChange(event.target.checked);
            onValueChange?.();
          }}
        />
        {label}
      </label>
      <FieldNote name={name} />
    </div>
  );
}
