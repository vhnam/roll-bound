'use client';

import { FilmStockForm } from '#/features/film-stocks/components/film-stock-form';
import { useAddFilmStockForm } from '#/features/film-stocks/hooks/use-add-film-stock-form';

export function AddFilmStockForm() {
  return (
    <FilmStockForm
      heading="Add film stock"
      submitLabel="Add film stock"
      controller={useAddFilmStockForm()}
    />
  );
}
