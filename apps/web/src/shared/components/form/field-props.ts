import type {
  Control,
  FieldPath,
  FieldPathByValue,
  FieldValues,
} from 'react-hook-form';

/** What every <X>Field takes: which form value it controls. */
export type FieldControlProps<
  Values extends FieldValues,
  Value,
  Output,
  Name extends FieldPath<Values> = FieldPathByValue<Values, Value>,
> = {
  // The resolver context is not read by a field.
  // oxlint-disable-next-line typescript/no-explicit-any
  control: Control<Values, any, Output>;
  name: Name;
};
