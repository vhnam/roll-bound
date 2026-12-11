import { cn } from 'cn';
import { useState } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';
import { DatePicker } from '@roll-bound/ui/composed/date-picker';
import { RichTextEditor } from '@roll-bound/ui/composed/rich-text-editor';
import { toIsoDate } from '@roll-bound/ui/lib/iso-date';

import {
  type DetailsFields,
  NOTES_MAX_LENGTH,
} from '#/features/gear/common/gear-form';
import {
  CONDITION_LABELS,
  CONDITIONS,
} from '#/features/gear/common/gear.constants';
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
    register,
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
  const hasError = SECTION_FIELDS.some((name) => errors[name]);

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
        <Field data-invalid={!!errors.serialNumber}>
          <FieldLabel htmlFor="serialNumber">Serial number</FieldLabel>
          <Input
            id="serialNumber"
            placeholder="e.g. 008412"
            className="font-mono"
            aria-invalid={!!errors.serialNumber}
            {...register('serialNumber')}
          />
          <FieldDescription>
            Saved as typed, leading zeros included, to tell copies apart.
          </FieldDescription>
          <FieldError errors={[errors.serialNumber]} />
        </Field>
      )}

      <Field data-invalid={!!errors.condition}>
        <FieldLabel htmlFor="condition">Condition</FieldLabel>
        <Controller
          name="condition"
          control={control}
          render={({ field }) => (
            <Select
              items={CONDITION_LABELS}
              value={field.value || null}
              onValueChange={(value) => {
                field.onChange(value ?? '');
                onEdit();
              }}
            >
              <SelectTrigger
                id="condition"
                ref={field.ref}
                className="w-full"
                aria-invalid={!!errors.condition}
                onBlur={field.onBlur}
              >
                <SelectValue placeholder="Not recorded" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Not recorded</SelectItem>
                {CONDITIONS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {CONDITION_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FieldDescription>Physical and optical grade.</FieldDescription>
        <FieldError errors={[errors.condition]} />
      </Field>

      <Field data-invalid={!!errors.purchaseDate}>
        <FieldLabel htmlFor="purchaseDate">Purchase date</FieldLabel>
        <Controller
          name="purchaseDate"
          control={control}
          render={({ field }) => (
            <DatePicker
              id="purchaseDate"
              buttonRef={field.ref}
              value={field.value}
              maxDate={today}
              isInvalid={!!errors.purchaseDate}
              onChange={(value) => {
                field.onChange(value);
                onEdit();
              }}
            />
          )}
        />
        <FieldError errors={[errors.purchaseDate]} />
      </Field>

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-[1fr_10rem] gap-2">
          <Field data-invalid={!!errors.purchaseAmount}>
            <FieldLabel htmlFor="purchaseAmount">Purchase price</FieldLabel>
            <Input
              id="purchaseAmount"
              inputMode="decimal"
              placeholder="e.g. 420.00"
              className="font-mono"
              aria-invalid={!!errors.purchaseAmount}
              aria-describedby="purchasePriceHint"
              {...register('purchaseAmount')}
            />
            <FieldError errors={[errors.purchaseAmount]} />
          </Field>
          <Field data-invalid={!!errors.purchaseCurrency}>
            <FieldLabel htmlFor="purchaseCurrency">Currency</FieldLabel>
            <Input
              id="purchaseCurrency"
              placeholder="USD"
              maxLength={3}
              autoCapitalize="characters"
              className="font-mono uppercase"
              aria-invalid={!!errors.purchaseCurrency}
              aria-describedby="purchasePriceHint"
              {...register('purchaseCurrency')}
            />
            <FieldError errors={[errors.purchaseCurrency]} />
          </Field>
        </div>
        <FieldDescription id="purchasePriceHint">
          Enter the amount and a three-letter currency code, or leave both
          empty.
        </FieldDescription>
      </div>

      <Field data-invalid={!!errors.notes}>
        <div className="flex items-baseline justify-between gap-4">
          <FieldLabel id="notesLabel" htmlFor="notes">
            Notes
          </FieldLabel>
          <span
            id="notesCount"
            className={cn(
              'font-mono text-xs text-muted-foreground',
              notes.length > NOTES_MAX_LENGTH && 'text-destructive'
            )}
          >
            {notes.length.toLocaleString('en')} /{' '}
            {NOTES_MAX_LENGTH.toLocaleString('en')}
          </span>
        </div>
        <Controller
          name="notes"
          control={control}
          render={({ field }) => (
            <RichTextEditor
              id="notes"
              aria-labelledby="notesLabel"
              placeholder="e.g. Clean glass, no haze or fungus. Comes with the original hood."
              aria-describedby="notesCount notesHint"
              aria-invalid={!!errors.notes}
              value={field.value}
              onChange={(markdown) => {
                field.onChange(markdown);
                onEdit();
              }}
              onBlur={field.onBlur}
            />
          )}
        />
        <FieldDescription id="notesHint">
          Kept private to your inventory.
        </FieldDescription>
        <FieldError errors={[errors.notes]} />
      </Field>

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
