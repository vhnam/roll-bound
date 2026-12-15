'use client';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';

export function AddFilmRollForm({
  filmStockId,
  resumeRoll,
}: {
  filmStockId?: string;
  resumeRoll?: boolean;
}) {
  return <FilmRollForm filmStockId={filmStockId} resumeRoll={resumeRoll} />;
}
