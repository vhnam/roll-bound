import { cn } from 'cn';
import { useFormatter } from 'next-intl';
import dynamic from 'next/dynamic';
import { type FieldValues, useController } from 'react-hook-form';

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FieldNote } from './field-note';
import type { FieldControlProps } from './field-props';

/** Tiptap is large: load the editor in its own chunk, only on pages with a form. */
const RichTextEditor = dynamic(
  () =>
    import('@roll-bound/ui/composed/rich-text-editor').then(
      (module) => module.RichTextEditor
    ),
  { loading: () => <Skeleton className="h-24 w-full" /> }
);

type RichTextFieldProps<Values extends FieldValues, Output> = FieldControlProps<
  Values,
  string,
  Output
> & {
  label: string;
  placeholder?: string;
  description: string;
  /** Shown as a character count beside the label. */
  maxLength: number;
  onValueChange?: () => void;
  variant?: 'full' | 'notes';
};

/** A labeled rich text (Markdown) editor controlled by React Hook Form. */
export function RichTextField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  placeholder,
  description,
  maxLength,
  onValueChange,
  variant,
}: RichTextFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });
  const { length } = field.value;
  const format = useFormatter();
  const fieldMessage = useFieldMessage();
  const message = fieldMessage(fieldState.error?.message);

  return (
    <Field data-invalid={!!fieldState.error}>
      <div className="flex items-baseline justify-between gap-4">
        <FieldLabel id={`${name}Label`} htmlFor={name}>
          {label}
        </FieldLabel>
        <span
          id={`${name}Count`}
          className={cn(
            'font-mono text-xs text-muted-foreground',
            length > maxLength && 'text-destructive'
          )}
        >
          {format.number(length)} / {format.number(maxLength)}
        </span>
      </div>
      <RichTextEditor
        id={name}
        aria-labelledby={`${name}Label`}
        aria-describedby={
          fieldState.error
            ? `${name}Count ${name}Hint ${name}-error`
            : `${name}Count ${name}Hint`
        }
        aria-invalid={!!fieldState.error}
        variant={variant}
        placeholder={placeholder}
        value={field.value}
        onChange={(markdown) => {
          field.onChange(markdown);
          onValueChange?.();
        }}
        onBlur={field.onBlur}
      />
      <FieldDescription id={`${name}Hint`}>{description}</FieldDescription>
      <FieldNote name={name} />
      {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
    </Field>
  );
}
