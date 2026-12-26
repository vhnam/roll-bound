import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import { readKnownRollIds } from '#/features/lab-receipts/queries/known-roll-ids';
import {
  receiptFieldErrors,
  receiptFormSchema,
  type ReceiptFormValues,
} from '#/features/lab-receipts/schema/receipt-form.schema';

import { useFormSaveMessage } from '#/shared/hooks/use-form-save-message';
import type { ApiError } from '#/shared/lib/api-client';
import { rollsQuery } from '#/shared/lib/rolls-query';

export function useReceiptFormState(defaultValues: ReceiptFormValues) {
  const form = useForm<ReceiptFormValues>({
    resolver: zodResolver(receiptFormSchema),
    defaultValues,
  });
  const queryClient = useQueryClient();
  const rolls = useQuery(rollsQuery);
  const message = useFormSaveMessage(form, receiptFieldErrors);

  function showRefusal(error: ApiError) {
    // A linked roll may be gone: read the rolls again, so the next save leaves it out.
    if (error.fields && 'rollIds' in error.fields)
      void queryClient.invalidateQueries({ queryKey: rollsQuery.queryKey });
    message.showRefusal(error);
  }

  return {
    form,
    ...message,
    showRefusal,
    rolls,
    readKnownRollIds: (ids: string[]) => readKnownRollIds(queryClient, ids),
  };
}
