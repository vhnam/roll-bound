'use client';

import { useTranslations } from 'next-intl';
import { type UseFormReturn, useController } from 'react-hook-form';

import { LAB_RECEIPT_ROLLS_MAX } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { FieldError } from '@roll-bound/ui/components/field';

import type { useReceiptFormState } from '#/features/lab-receipts/hooks/use-receipt-form-state';
import { useRollName } from '#/features/lab-receipts/hooks/use-roll-name';
import {
  type ReceiptFormValues,
  withoutRoll,
} from '#/features/lab-receipts/schema/receipt-form.schema';

import { FieldNote } from '#/shared/components/form/field-note';
import { SearchSelectField } from '#/shared/components/form/search-select-field';
import { useFieldMessage } from '#/shared/hooks/use-field-message';

/** The receipt's rolls: a search that adds one, and the chosen ones below. */
export function ReceiptRollChoice({
  form,
  rolls,
  onValueChange,
}: {
  form: UseFormReturn<ReceiptFormValues>;
  rolls: ReturnType<typeof useReceiptFormState>['rolls'];
  onValueChange: () => void;
}) {
  const translate = useTranslations('labReceipts');
  const rollName = useRollName();
  const fieldMessage = useFieldMessage();
  const { field, fieldState } = useController({
    control: form.control,
    name: 'rollIds',
  });
  const chosen = field.value.flatMap((id) => {
    const roll = rolls.data?.find((item) => item.id === id);
    return roll ? [roll] : [];
  });
  const message = fieldMessage(fieldState.error?.message);

  return (
    <div className="flex flex-col gap-2">
      <SearchSelectField
        control={form.control}
        name="rollChoice"
        label={translate('rolls')}
        placeholder={translate('searchRolls')}
        noMatchText={translate('noRollMatch')}
        disabled={field.value.length >= LAB_RECEIPT_ROLLS_MAX}
        options={(rolls.data ?? [])
          .filter((roll) => !field.value.includes(roll.id))
          .map((roll) => ({ value: roll.id, label: rollName(roll) }))}
        onValueChange={() => {
          const id = form.getValues('rollChoice');
          if (id) field.onChange([...field.value, id]);
          form.setValue('rollChoice', '');
          onValueChange();
        }}
      />
      {rolls.isError && (
        <p role="alert" className="text-sm">
          {translate('rollsLoadFailed')}{' '}
          <Button
            type="button"
            variant="link"
            onClick={() => void rolls.refetch()}
          >
            {translate('retry')}
          </Button>
        </p>
      )}
      {chosen.length > 0 && (
        <ul aria-label={translate('chosenRolls')} className="border">
          {chosen.map((roll) => (
            <li
              key={roll.id}
              className="flex items-center justify-between gap-3 px-3 py-1 even:bg-muted/50"
            >
              <span>{rollName(roll)}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={translate('removeRoll', { roll: rollName(roll) })}
                onClick={() => {
                  field.onChange(field.value.filter((id) => id !== roll.id));
                  form.setValue(
                    'lines',
                    withoutRoll(form.getValues('lines'), roll.id),
                    { shouldDirty: true }
                  );
                  onValueChange();
                }}
              >
                {translate('remove')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <FieldNote name="rollIds" />
      {message && <FieldError>{message}</FieldError>}
    </div>
  );
}
