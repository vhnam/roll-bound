'use client';

import { useTranslations } from 'next-intl';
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
  /** Offers this "no lab" choice in place of Add lab. */
  noneLabel?: string;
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
  noneLabel,
  ...props
}: LabChoiceFieldProps<Values, Output>) {
  const translate = useTranslations('labDetails.choice');
  const { options } = useLabChoice(currentLabId, currentLabId);
  const addLab = useAddLabFromChoice(onAddLab);
  return (
    <SearchSelectField
      {...props}
      control={control}
      name={name}
      label={label}
      placeholder={translate('search')}
      noMatchText={translate('noMatch')}
      options={[
        ...options,
        noneLabel
          ? { value: '', label: noneLabel, pinned: true }
          : {
              value: ADD_LAB,
              label: translate('add'),
              content: (
                <span className="flex w-full items-center justify-center border border-input px-3 py-2 font-medium text-popover-foreground group-data-highlighted/action:bg-accent group-data-highlighted/action:text-accent-foreground">
                  {translate('add')}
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
