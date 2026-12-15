import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useFilmStockFormState } from '#/features/film-stocks/hooks/use-film-stock-form-state';
import {
  useFilmStockWorkspace,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  type FilmStock,
  filmStockQuery,
  useCreateFilmStockMutation,
} from '#/features/film-stocks/queries';
import {
  EMPTY_FILM_STOCK_FORM,
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import { ApiError } from '#/shared/lib/api-client';

export function useAddFilmStockForm(returnToRoll?: string) {
  const router = useRouter();
  const workspace = useFilmStockWorkspace();
  const queryClient = useQueryClient();
  const [draftId] = useState(() => crypto.randomUUID());
  const [navigating, startTransition] = useTransition();
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useCreateFilmStockMutation(
    workspace.createStock
  );
  const state = useFilmStockFormState(EMPTY_FILM_STOCK_FORM);
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  function added(stock: FilmStock) {
    toast.add({
      title: `${stock.brand} ${stock.name} was added.`,
      type: 'success',
    });
    startTransition(() =>
      router.replace(
        returnToRoll
          ? `${returnToRoll}?resumeRoll=1&filmStockId=${encodeURIComponent(stock.id)}`
          : workspace.savedPath(stock.id)
      )
    );
  }

  async function confirmAdd(fields: ReturnType<typeof toFilmStockFields>) {
    try {
      const saved =
        workspace.scope === 'personal'
          ? await queryClient.fetchQuery(filmStockQuery(draftId))
          : (
              await queryClient.fetchQuery({
                ...workspaceStocksQuery(workspace),
                staleTime: 0,
              })
            ).find((stock) => stock.id === draftId);
      if (!saved) throw new Error('Save not confirmed.');
      if (
        saved.scope === workspace.scope &&
        JSON.stringify(toFilmStockFormValues(saved)) ===
          JSON.stringify(
            toFilmStockFormValues({
              ...fields,
              id: draftId,
              scope: workspace.scope,
              status: 'active',
              version: 1,
            } as FilmStock)
          )
      ) {
        added(saved);
        return;
      }
      setIsUnconfirmed(false);
      setMessage({
        text: 'That ID belongs to another stock. Reload and try again.',
        isError: true,
      });
    } catch {
      setIsUnconfirmed(true);
      setMessage({
        text: `Could not confirm whether this stock was saved. It may still be saved. Press ${workspace.addLabel} to try again.`,
        isError: true,
      });
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const fields = toFilmStockFields(values);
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

  const hasUnsavedChanges = isDirty || isUnconfirmed;
  return {
    ...state,
    hasUnsavedChanges,
    isSaving: isSubmitting || navigating,
    onSubmit,
  };
}
