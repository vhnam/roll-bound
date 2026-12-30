'use client';

import { useTranslations } from 'next-intl';
import { type UseFormReturn, useFieldArray, useWatch } from 'react-hook-form';

import {
  LAB_RECEIPT_LINE_TYPES,
  LAB_RECEIPT_LINES_MAX,
  NOTES_MAX_LENGTH,
} from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import type { useReceiptFormState } from '#/features/lab-receipts/hooks/use-receipt-form-state';
import { useRollOptions } from '#/features/lab-receipts/hooks/use-roll-name';
import type { ReceiptFormValues } from '#/features/lab-receipts/schema/receipt-form.schema';

import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';
import { FieldNote } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SelectField } from '#/shared/components/form/select-field';

/** The receipt's line items. A line's rolls are chosen from the receipt's. */
export function ReceiptLines({
  form,
  rolls,
  onValueChange,
}: {
  form: UseFormReturn<ReceiptFormValues>;
  rolls: ReturnType<typeof useReceiptFormState>['rolls'];
  onValueChange: () => void;
}) {
  const translate = useTranslations('labReceipts');
  const { control } = form;
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const lines = useWatch({ control, name: 'lines' });
  const rollIds = useWatch({ control, name: 'rollIds' });
  const rollOptions = useRollOptions(rolls.data)(rollIds);
  const typeOptions = LAB_RECEIPT_LINE_TYPES.map((type) => ({
    value: type,
    label: translate(`lineTypes.${type}`),
  }));

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-medium">{translate('lines')}</h2>
      {fields.map((item, index) => (
        <fieldset key={item.key} className="flex flex-col gap-3 border p-3">
          <legend className="px-1 text-sm">
            {translate('lineNumber', { number: index + 1 })}
          </legend>
          <InputField
            control={control}
            name={`lines.${index}.title`}
            label={translate('lineTitle')}
          />
          <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-4">
            <SelectField
              control={control}
              name={`lines.${index}.type`}
              label={translate('lineType')}
              options={typeOptions}
              required
              onValueChange={onValueChange}
            />
            <InputField
              control={control}
              name={`lines.${index}.amount`}
              label={translate(
                lines[index]?.type === 'discount' ? 'discountAmount' : 'amount'
              )}
              inputMode="decimal"
              aria-required
            />
            <Button
              type="button"
              variant="ghost"
              className="self-end"
              aria-label={translate('removeLine', { number: index + 1 })}
              onClick={() => {
                remove(index);
                onValueChange();
              }}
            >
              {translate('remove')}
            </Button>
          </div>
          <RichTextField
            control={control}
            name={`lines.${index}.description`}
            label={translate('lineDescription')}
            description={translate('lineDescriptionHelp')}
            maxLength={NOTES_MAX_LENGTH}
            onValueChange={onValueChange}
            variant="notes"
          />
          {rollOptions.length > 0 && (
            <CheckboxGroupField
              control={control}
              name={`lines.${index}.rollIds`}
              label={translate('lineRolls')}
              options={rollOptions}
            />
          )}
        </fieldset>
      ))}
      <FieldNote name="lines" />
      <div>
        <Button
          type="button"
          variant="outline"
          disabled={fields.length >= LAB_RECEIPT_LINES_MAX}
          onClick={() => {
            append({
              type: '',
              title: '',
              description: '',
              amount: '',
              rollIds: [],
            });
            onValueChange();
          }}
        >
          {translate('addLine')}
        </Button>
      </div>
    </div>
  );
}
