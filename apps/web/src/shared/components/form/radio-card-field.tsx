import type { ReactNode } from 'react';
import { type FieldValues, useController } from 'react-hook-form';

import { FieldError } from '@roll-bound/ui/components/field';

import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

type RadioCardFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string, Output> & {
  label: string;
  options: readonly { value: string; label: string; hint: string }[];
  /** Announced under the cards, above the error. */
  notice?: ReactNode;
  onValueChange?: () => void;
};

/** One choice among cards with a title and a hint, controlled by React Hook Form. */
export function RadioCardField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  options,
  notice,
  onValueChange,
}: RadioCardFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const fieldMessage = useFieldMessage();
  const message = fieldMessage(fieldState.error?.message);

  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-invalid={!!fieldState.error}
      aria-describedby={`${name}Message`}
    >
      <legend className="mb-2 text-xs font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-4">
        {options.map((option, index) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 border p-3 transition-colors has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name={name}
              // The first card takes focus when the form refuses the choice.
              ref={index === 0 ? field.ref : undefined}
              value={option.value}
              checked={field.value === option.value}
              onBlur={field.onBlur}
              onChange={() => {
                field.onChange(option.value);
                onValueChange?.();
              }}
              // Named by the title alone; the hint describes it.
              aria-labelledby={`${name}-${option.value}`}
              aria-describedby={`${name}-${option.value}-hint`}
              className="mt-0.5 size-4 accent-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span
                id={`${name}-${option.value}`}
                className="text-xs font-medium"
              >
                {option.label}
              </span>
              <span
                id={`${name}-${option.value}-hint`}
                className="text-xs text-muted-foreground"
              >
                {option.hint}
              </span>
            </span>
          </label>
        ))}
      </div>
      <div id={`${name}Message`} aria-live="polite">
        {notice}
        <FieldNote name={name} />
        {message && <FieldError>{message}</FieldError>}
      </div>
    </fieldset>
  );
}
