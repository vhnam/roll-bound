import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { FieldDescription } from '@roll-bound/ui/components/field';
import { toIsoDate } from '@roll-bound/ui/lib/date';

import { CONDITIONS } from '#/features/gear/common/constants/gear.constants';
import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import {
  type DetailsFields,
  NOTES_MAX_LENGTH,
} from '#/features/gear/common/schema/gear-form';

import { useFormatDate } from '#/shared/components/details-card';
import { CurrencyField } from '#/shared/components/form/currency-field';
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
  const translate = useTranslations('gear.purchase');
  const labels = useGearLabels();
  const formatDate = useFormatDate();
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
    condition && labels.condition[condition],
  ].filter(Boolean);
  const hidden = (amount.trim() || currency ? 1 : 0) + (notes.trim() ? 2 : 0);
  const summary =
    known.join(', ') ||
    // 1: a price, 2: notes, 3: both.
    (hidden > 0 && translate('hidden', { which: hidden })) ||
    null;

  return (
    <FormSection
      title={translate('title')}
      summary={summary}
      hasError={hasError}
    >
      <FieldDescription>{translate('allOptional')}</FieldDescription>

      <DatePickerField
        control={control}
        name="purchaseDate"
        label={translate('date')}
        maxDate={today}
        onValueChange={onEdit}
      />

      <div className="grid grid-cols-[1fr_10rem] items-start gap-2">
        <InputField
          control={control}
          name="purchaseAmount"
          label={translate('price')}
          inputMode="decimal"
          placeholder={translate('pricePlaceholder')}
          className="font-mono"
        />
        <CurrencyField
          control={control}
          name="purchaseCurrency"
          value={currency}
          onValueChange={onEdit}
        />
      </div>

      <SelectField
        control={control}
        name="condition"
        label={translate('condition')}
        options={[
          { value: null, label: translate('notSet') },
          ...selectOptions(CONDITIONS, labels.condition),
        ]}
        placeholder={translate('notSet')}
        onValueChange={onEdit}
      />

      <RichTextField
        control={control}
        name="notes"
        label={translate('notes')}
        placeholder={translate('notesPlaceholder')}
        description={translate('notesHint')}
        maxLength={NOTES_MAX_LENGTH}
        variant="notes"
        onValueChange={onEdit}
      />
    </FormSection>
  );
}
