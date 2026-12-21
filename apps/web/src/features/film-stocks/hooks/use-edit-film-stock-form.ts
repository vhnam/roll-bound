import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { toast } from '@roll-bound/ui/components/toast';

import { useFilmStockFormState } from '#/features/film-stocks/hooks/use-film-stock-form-state';
import { useFilmStockStatus } from '#/features/film-stocks/hooks/use-film-stock-status';
import {
  useFilmStockWorkspace,
  workspaceStockQuery,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { describeFilmStockValue } from '#/features/film-stocks/lib/film-stock-describe';
import {
  type FilmStock,
  useUpdateFilmStockMutation,
} from '#/features/film-stocks/queries';
import {
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import { useEditSave } from '#/shared/hooks/use-edit-save';
import { useLabels } from '#/shared/hooks/use-labels';

const FORMAT_GROUPS = [['formatFamily', 'formats', 'motionPictureFormats']];

export function useEditFilmStockForm(stock: FilmStock) {
  const translate = useTranslations('filmStocks');
  const router = useRouter();
  const queryClient = useQueryClient();
  const workspace = useFilmStockWorkspace();
  const statusActions = useFilmStockStatus();
  const labels = useLabels();
  const { data: stocks = [] } = useQuery(workspaceStocksQuery(workspace));
  const isStatusPending = statusActions.isPending(stock.id);
  const [navigating, startTransition] = useTransition();
  const { mutateAsync: update } = useUpdateFilmStockMutation(
    workspace.updateStock
  );
  const state = useFilmStockFormState(toFilmStockFormValues(stock));
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;
  const edit = useEditSave({
    item: stock,
    noun: translate('noun'),
    title: (item) => `${item.brand} ${item.name}`,
    form,
    toValues: toFilmStockFormValues,
    toItem: (base, values) => ({ ...base, ...toFilmStockFields(values) }),
    update: (item) =>
      update({
        id: item.id,
        ...toFilmStockFields(toFilmStockFormValues(item)),
        status: item.status,
        expectedVersion: item.version,
      }),
    fetchLatest: (id) =>
      queryClient.fetchQuery(workspaceStockQuery(workspace, id)),
    groupsOf: () => FORMAT_GROUPS,
    describe: (field, value) =>
      describeFilmStockValue({
        field,
        value,
        labels,
        translate,
        originals: stock.originalStock
          ? [...stocks, stock.originalStock]
          : stocks,
      }),
    onSaved: (saved) => {
      toast.add({ title: translate('saved'), type: 'success' });
      startTransition(() => router.replace(workspace.afterEditPath(saved.id)));
    },
    onRefused: state.showRefusal,
    setMessage,
  });
  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    await edit.save(values);
  }, state.onInvalid);
  const hasUnsavedChanges = !edit.isDeleted && (isDirty || edit.isUnconfirmed);
  const isBusy =
    isSubmitting || navigating || edit.isSending || isStatusPending;
  const canDiscardChanges =
    isDirty && !isBusy && !edit.isUnconfirmed && !edit.isBlocked;

  function discardChanges() {
    if (!canDiscardChanges) return;
    form.reset(toFilmStockFormValues(stock));
    setMessage(null);
  }

  return {
    ...state,
    statusActions,
    canChangeStatus: !hasUnsavedChanges && !isBusy && !edit.isBlocked,
    canDiscardChanges,
    discardChanges,
    edit,
    isUnconfirmed: edit.isUnconfirmed,
    isSaveBlocked: edit.isBlocked || isStatusPending,
    isSending: edit.isSending || isStatusPending,
    hasUnsavedChanges,
    isSaving: isSubmitting || navigating,
    onSubmit,
  };
}
