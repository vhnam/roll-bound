'use client';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';

export function AddFilmRollForm({ filmStockId }: { filmStockId?: string }) {
  return <FilmRollForm filmStockId={filmStockId} />;
}
