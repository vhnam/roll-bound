'use client';

import { FilmStockForm } from '#/features/film-stocks/components/film-stock-form';
import { useAddFilmStockForm } from '#/features/film-stocks/hooks/use-add-film-stock-form';
import { useFilmStockWorkspace } from '#/features/film-stocks/hooks/use-film-stock-workspace';

export function AddFilmStockForm({
  returnToRoll,
}: { returnToRoll?: string } = {}) {
  const workspace = useFilmStockWorkspace();
  return (
    <FilmStockForm
      heading={workspace.addLabel}
      submitLabel={workspace.addLabel}
      controller={useAddFilmStockForm(returnToRoll)}
      cancelHref={returnToRoll ? `${returnToRoll}?resumeRoll=1` : undefined}
    />
  );
}
