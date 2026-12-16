'use client';

import type { FieldValues } from 'react-hook-form';

import {
  useAddLabFromChoice,
  useLabChoice,
} from '#/features/labs/hooks/use-lab-choice';

import type { FieldControlProps } from '#/shared/components/form/field-props';
import { SearchSelectField } from '#/shared/components/form/search-select-field';

export type LabChoiceFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string, Output> & {
  label: string;
  /** The lab the saved record names: kept, labelled, even when archived. */
  currentLabId?: string | null;
  /** Keeps the record's draft before Add lab opens; false stays here. */
  onAddLab?: () => boolean | void;
  disabled?: boolean;
  required?: boolean;
  onValueChange?: () => void;
};

const ADD_LAB = 'add-new-lab';

/**
 * The lab choice for a roll's development or a scan. The labs feature owns it;
 * roll screens get it from their route, since features do not import each other.
 */
export function LabChoiceField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  currentLabId,
  onAddLab,
  ...props
}: LabChoiceFieldProps<Values, Output>) {
  const { options } = useLabChoice(currentLabId, currentLabId);
  const addLab = useAddLabFromChoice(onAddLab);
  return (
    <SearchSelectField
      {...props}
      control={control}
      name={name}
      label={label}
      placeholder="Search labs"
      noMatchText="No matching labs."
      options={[
        ...options,
        {
          value: ADD_LAB,
          label: 'Add lab',
          content: (
            <span className="flex w-full items-center justify-center border border-input px-3 py-2 font-medium text-popover-foreground group-data-highlighted/action:bg-accent group-data-highlighted/action:text-accent-foreground">
              Add lab
            </span>
          ),
          pinned: true,
          action: true,
          onSelect: addLab,
        },
      ]}
    />
  );
}
