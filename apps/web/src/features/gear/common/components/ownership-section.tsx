import { useState } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { Button } from '@roll-bound/ui/components/button';
import { FieldDescription } from '@roll-bound/ui/components/field';
import { toIsoDate } from '@roll-bound/ui/lib/iso-date';

import {
  type DetailsFields,
  NOTES_MAX_LENGTH,
} from '#/features/gear/common/gear-form';
import {
  CONDITION_LABELS,
  CONDITIONS,
} from '#/features/gear/common/gear.constants';

import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { useFieldNotes } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';
import { useListMessage } from '#/shared/hooks/use-list-message';

import { FormSection } from './form-section';

const DETAIL_FIELDS = [
  'condition',
  'purchaseDate',
  'purchaseAmount',
  'purchaseCurrency',
  'notes',
] as const;

type OwnershipSectionProps<Values extends DetailsFields, Context, Output> = {
  form: UseFormReturn<Values, Context, Output>;
  title: string;
  /** False when the form shows the serial number outside this section. */
  includeSerialNumber?: boolean;
  /** Called after a change the form's change event doesn't see (a click). */
  onEdit: () => void;
};

/** Condition, purchase and notes, and the serial number if asked: an optional section. */
export function OwnershipSection<
  Values extends DetailsFields,
  Context,
  Output,
>({
  form: anyForm,
  title,
  includeSerialNumber = true,
  onEdit,
}: OwnershipSectionProps<Values, Context, Output>) {
  // shortcut: one cast; the constraint guarantees these fields, RHF's types can't express it.
  const form = anyForm as unknown as UseFormReturn<DetailsFields>;
  const SECTION_FIELDS: readonly (keyof DetailsFields)[] = includeSerialNumber
    ? ['serialNumber', ...DETAIL_FIELDS]
    : DETAIL_FIELDS;
  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;
  // A purchase can't be in the future; fixed when the form opens.
  const [today] = useState(() => toIsoDate(new Date()));
  const messages = useListMessage();
  const [condition, , amount, currency, notes] = watch(DETAIL_FIELDS);
  const serialNumber = includeSerialNumber ? watch('serialNumber') : '';
  const isEmpty =
    [serialNumber, condition, amount, currency, notes].every(
      (value) => value.trim() === ''
    ) && !watch('purchaseDate');
  const fieldNotes = useFieldNotes();
  const hasError = SECTION_FIELDS.some(
    (name) => errors[name] || fieldNotes[name]
  );

  const summary =
    [
      serialNumber.trim() && `SN ${serialNumber.trim()}`,
      condition && CONDITION_LABELS[condition],
      amount.trim() && `${amount.trim()} ${currency.trim().toUpperCase()}`,
    ]
      .filter(Boolean)
      .join(' · ') || null;

  function setDetails(details: readonly string[]) {
    SECTION_FIELDS.forEach((name, index) =>
      setValue(name, details[index] ?? '', { shouldDirty: true })
    );
  }

  function clearDetails() {
    const saved = SECTION_FIELDS.map((name) => form.getValues(name));
    setDetails([]);
    form.clearErrors([...SECTION_FIELDS]);
    onEdit();
    messages.show({
      title: `${title.replace(' (optional)', '')} cleared.`,
      action: {
        label: 'Undo clear',
        onClick: () => {
          setDetails(saved);
          messages.close();
          onEdit();
        },
      },
    });
  }

  return (
    <FormSection title={title} summary={summary} hasError={hasError}>
      {includeSerialNumber && (
        <InputField
          control={control}
          name="serialNumber"
          label="Serial number"
          placeholder="e.g. 008412"
          className="font-mono"
          description="Saved as typed, leading zeros included, to tell copies apart."
        />
      )}

      <SelectField
        control={control}
        name="condition"
        label="Condition"
        options={[
          { value: null, label: 'Not recorded' },
          ...selectOptions(CONDITIONS, CONDITION_LABELS),
        ]}
        placeholder="Not recorded"
        description="Physical and optical grade."
        onValueChange={onEdit}
      />

      <DatePickerField
        control={control}
        name="purchaseDate"
        label="Purchase date"
        maxDate={today}
        onValueChange={onEdit}
      />

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-[1fr_10rem] gap-2">
          <InputField
            control={control}
            name="purchaseAmount"
            label="Purchase price"
            inputMode="decimal"
            placeholder="e.g. 420.00"
            className="font-mono"
            aria-describedby="purchasePriceHint"
          />
          <InputField
            control={control}
            name="purchaseCurrency"
            label="Currency"
            placeholder="USD"
            maxLength={3}
            autoCapitalize="characters"
            className="font-mono uppercase"
            aria-describedby="purchasePriceHint"
          />
        </div>
        <FieldDescription id="purchasePriceHint">
          Enter the amount and a three-letter currency code, or leave both
          empty.
        </FieldDescription>
      </div>

      <RichTextField
        control={control}
        name="notes"
        label="Notes"
        placeholder="e.g. Clean glass, no haze or fungus. Comes with the original hood."
        description="Kept private to your inventory."
        maxLength={NOTES_MAX_LENGTH}
        onValueChange={onEdit}
      />

      <div className="flex justify-end border-t pt-4">
        <Button
          type="button"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          disabled={isEmpty}
          onClick={clearDetails}
        >
          Clear details
        </Button>
      </div>
    </FormSection>
  );
}
