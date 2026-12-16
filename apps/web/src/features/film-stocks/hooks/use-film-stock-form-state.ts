import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
  filmStockFormSchema,
  type FilmStockFormValues,
  filmStockFieldErrors,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import { useFormSaveMessage } from '#/shared/hooks/use-form-save-message';

export function useFilmStockFormState(defaultValues: FilmStockFormValues) {
  const form = useForm<FilmStockFormValues>({
    resolver: zodResolver(filmStockFormSchema),
    defaultValues,
  });
  return { form, ...useFormSaveMessage(form, filmStockFieldErrors) };
}
