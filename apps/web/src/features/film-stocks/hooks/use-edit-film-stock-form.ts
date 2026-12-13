import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { toast } from '@roll-bound/ui/components/toast';

import { filmStockPath } from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockFormState } from '#/features/film-stocks/hooks/use-film-stock-form-state';
import {
  type FilmStock,
  useUpdateFilmStockMutation,
} from '#/features/film-stocks/queries';
import {
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import { ApiError } from '#/shared/lib/api-client';

export function useEditFilmStockForm(stock: FilmStock) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const { mutateAsync: update } = useUpdateFilmStockMutation();
  const state = useFilmStockFormState(toFilmStockFormValues(stock));
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    try {
      const saved = await update({
        id: stock.id,
        ...toFilmStockFields(values),
        status: stock.status,
        expectedVersion: stock.version,
      });
      toast.add({ title: 'Film stock changes saved.', type: 'success' });
      startTransition(() => router.replace(filmStockPath(saved.id)));
    } catch (error) {
      if (error instanceof ApiError) {
        state.showRefusal(error);
      } else {
        setMessage({
          text: 'Could not confirm the save. Your changes may have been saved.',
          isError: true,
        });
      }
    }
  }, state.onInvalid);

  return {
    ...state,
    hasUnsavedChanges: isDirty,
    isSaving: isSubmitting || navigating,
    onSubmit,
  };
}
