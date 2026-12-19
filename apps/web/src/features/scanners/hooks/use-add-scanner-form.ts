import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import {
  ERROR_CODES,
  type Scanner,
  type ScannerFields,
} from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useScannerFormState } from '#/features/scanners/hooks/use-scanner-form-state';
import {
  useScannerText,
  useScannerWorkspace,
  workspaceScannerQuery,
} from '#/features/scanners/hooks/use-scanner-workspace';
import {
  EMPTY_SCANNER_FORM,
  toScannerFields,
  toScannerFormValues,
} from '#/features/scanners/schema/scanner-form.schema';

import { ApiError } from '#/shared/lib/api-client';
import { returnUrl } from '#/shared/lib/form/return-draft';

export function useAddScannerForm(returnToRoll?: string) {
  const translate = useTranslations('scanners');
  const { addLabel } = useScannerText();
  const router = useRouter();
  const workspace = useScannerWorkspace();
  const queryClient = useQueryClient();
  const [draftId] = useState(() => crypto.randomUUID());
  const [navigating, startTransition] = useTransition();
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useMutation({
    mutationFn: workspace.createScanner,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: workspace.queryKey }),
  });
  const state = useScannerFormState(EMPTY_SCANNER_FORM);
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  function added(scanner: Scanner) {
    toast.add({
      title: translate('added', { name: scanner.name }),
      type: 'success',
    });
    startTransition(() =>
      router.replace(
        returnToRoll
          ? returnUrl(returnToRoll, { scannerId: scanner.id })
          : workspace.listPath
      )
    );
  }

  // The answer was lost: the scanner with the draft's ID is ours only if it holds what we sent.
  async function confirmAdd(fields: ScannerFields) {
    try {
      const saved = await queryClient.fetchQuery(
        workspaceScannerQuery(workspace, draftId)
      );
      const sent: Scanner = {
        ...fields,
        id: draftId,
        scope: workspace.scope,
        status: 'active',
        version: 1,
      };
      if (
        saved.scope === workspace.scope &&
        JSON.stringify(toScannerFormValues(saved)) ===
          JSON.stringify(toScannerFormValues(sent))
      ) {
        added(saved);
        return;
      }
      setIsUnconfirmed(false);
      setMessage({
        text: translate('idTaken'),
        isError: true,
      });
    } catch {
      setIsUnconfirmed(true);
      setMessage({
        text: translate('addUnconfirmed', { action: addLabel }),
        isError: true,
      });
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const fields = toScannerFields(values);
    try {
      added(await create({ id: draftId, ...fields }));
      setIsUnconfirmed(false);
    } catch (error) {
      if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
        state.showRefusal(error);
        return;
      }
      await confirmAdd(fields);
    }
  }, state.onInvalid);

  return {
    ...state,
    hasUnsavedChanges: isDirty || isUnconfirmed,
    isSaving: isSubmitting || navigating,
    isUnconfirmed,
    onSubmit,
  };
}
