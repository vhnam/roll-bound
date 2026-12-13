import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  filmStockFormSchema,
  type FilmStockFormValues,
  filmStockFieldErrors,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import type { ApiError } from '#/shared/lib/api-client';

export type FilmStockSaveMessage = { text: string; isError: boolean };

export function useFilmStockFormState(defaultValues: FilmStockFormValues) {
  const [message, setMessage] = useState<FilmStockSaveMessage | null>(null);
  const form = useForm<FilmStockFormValues>({
    resolver: zodResolver(filmStockFormSchema),
    defaultValues,
  });

  function showRefusal(error: ApiError) {
    const fields = filmStockFieldErrors(error.fields);
    fields.forEach(({ field, reason }, index) =>
      form.setError(field, { message: reason }, { shouldFocus: index === 0 })
    );
    setMessage({
      text: fields.length
        ? 'Not saved. Check the marked fields.'
        : `Not saved. ${error.message}`,
      isError: true,
    });
  }

  return {
    form,
    message,
    setMessage,
    showRefusal,
    onChange: () => setMessage(null),
    onInvalid: () =>
      setMessage({
        text: 'Not saved. Check the marked fields.',
        isError: true,
      }),
  };
}
