'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';

import { LAB_RECEIPT_ROLLS_MAX } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import type { useReceiptFormState } from '#/features/lab-receipts/hooks/use-receipt-form-state';
import { useRollOptions } from '#/features/lab-receipts/hooks/use-roll-name';
import {
  type ReceiptFormValues,
  withoutRoll,
} from '#/features/lab-receipts/schema/receipt-form.schema';

import { SearchListField } from '#/shared/components/form/search-list-field';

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
  const rollOptions = useRollOptions(rolls.data);

  return (
    <div className="flex flex-col gap-2">
      <SearchListField
        control={form.control}
        name="rollIds"
        label={translate('rolls')}
        placeholder={translate('searchRolls')}
        noMatchText={translate('noRollMatch')}
        options={rollOptions(rolls.data?.map((roll) => roll.id) ?? [])}
        max={LAB_RECEIPT_ROLLS_MAX}
        listLabel={translate('chosenRolls')}
        removeText={translate('remove')}
        removeLabel={(roll) => translate('removeRoll', { roll })}
        onValueChange={onValueChange}
        onRemove={(id) =>
          form.setValue('lines', withoutRoll(form.getValues('lines'), id), {
            shouldDirty: true,
          })
        }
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
    </div>
  );
}
