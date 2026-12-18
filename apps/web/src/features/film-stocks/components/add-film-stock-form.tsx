'use client';

import { FilmStockForm } from '#/features/film-stocks/components/film-stock-form';
import { useAddFilmStockForm } from '#/features/film-stocks/hooks/use-add-film-stock-form';
import { useFilmStockText } from '#/features/film-stocks/hooks/use-film-stock-workspace';

export function AddFilmStockForm({
  returnToRoll,
}: { returnToRoll?: string } = {}) {
  const { addLabel } = useFilmStockText();
  return (
    <FilmStockForm
      heading={addLabel}
      submitLabel={addLabel}
      controller={useAddFilmStockForm(returnToRoll)}
      cancelHref={returnToRoll ? `${returnToRoll}?resumeRoll=1` : undefined}
    />
  );
}
