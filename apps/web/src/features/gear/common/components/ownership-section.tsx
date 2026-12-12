import { useState } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { FieldDescription } from '@roll-bound/ui/components/field';
import { toIsoDate } from '@roll-bound/ui/lib/iso-date';

import {
  CONDITION_LABELS,
  CONDITIONS,
} from '#/features/gear/common/constants/gear.constants';
import {
  type DetailsFields,
  NOTES_MAX_LENGTH,
} from '#/features/gear/common/schema/gear-form';

import { formatDate } from '#/shared/components/details-card';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { useFieldNotes } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';

import { FormSection } from './form-section';

const SECTION_FIELDS = [
  'purchaseDate',
  'purchaseAmount',
  'purchaseCurrency',
  'condition',
  'notes',
] as const;

// The platform's ISO 4217 list.
const CURRENCIES = Intl.supportedValuesOf('currency');

type OwnershipSectionProps<Values extends DetailsFields, Context, Output> = {
  form: UseFormReturn<Values, Context, Output>;
  /** Called after a change the form's change event doesn't see (a click). */
  onEdit: () => void;
};

/** Purchase, condition and notes: an optional section. */
export function OwnershipSection<
  Values extends DetailsFields,
  Context,
  Output,
>({ form: anyForm, onEdit }: OwnershipSectionProps<Values, Context, Output>) {
  // shortcut: one cast; the constraint guarantees these fields, RHF's types can't express it.
  const form = anyForm as unknown as UseFormReturn<DetailsFields>;
  const {
    control,
    watch,
    formState: { errors },
  } = form;
  // A purchase can't be in the future; fixed when the form opens.
  const [today] = useState(() => toIsoDate(new Date()));
  const [date, amount, currency, condition, notes] = watch(SECTION_FIELDS);
  const fieldNotes = useFieldNotes();
  const hasError = SECTION_FIELDS.some(
    (name) => errors[name] || fieldNotes[name]
  );

  // The date and the condition; without both, only that a price or notes are set.
  const known = [
    date && formatDate(date),
    condition && CONDITION_LABELS[condition],
  ].filter(Boolean);
  const hidden = [
    (amount.trim() || currency) && 'price',
    notes.trim() && 'notes',
  ]
    .filter(Boolean)
    .join(', ');
  const summary =
    known.join(', ') ||
    (hidden && hidden[0]!.toUpperCase() + hidden.slice(1)) ||
    null;

  return (
    <FormSection
      title="Purchase, condition and notes"
      summary={summary}
      hasError={hasError}
    >
      <FieldDescription>All optional</FieldDescription>

      <DatePickerField
        control={control}
        name="purchaseDate"
        label="Purchase date"
        maxDate={today}
        onValueChange={onEdit}
      />

      <div className="grid grid-cols-[1fr_10rem] items-start gap-2">
        <InputField
          control={control}
          name="purchaseAmount"
          label="Price"
          inputMode="decimal"
          placeholder="e.g. 420.00"
          className="font-mono"
        />
        <SelectField
          control={control}
          name="purchaseCurrency"
          label="Currency"
          options={[
            { value: null, label: 'Not set' },
            // A saved code the platform doesn't list can still be chosen.
            ...[...new Set([...CURRENCIES, currency].filter(Boolean))].map(
              (code) => ({ value: code, label: code })
            ),
          ]}
          placeholder="Not set"
          onValueChange={onEdit}
        />
      </div>

      <SelectField
        control={control}
        name="condition"
        label="Condition"
        options={[
          { value: null, label: 'Not set' },
          ...selectOptions(CONDITIONS, CONDITION_LABELS),
        ]}
        placeholder="Not set"
        onValueChange={onEdit}
      />

      <RichTextField
        control={control}
        name="notes"
        label="Notes"
        placeholder="e.g. Clean glass, no haze or fungus. Comes with the original hood."
        description="Kept private to your inventory."
        maxLength={NOTES_MAX_LENGTH}
        variant="notes"
        onValueChange={onEdit}
      />
    </FormSection>
  );
}
