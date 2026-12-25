'use client';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import { useRollForm } from '#/features/film-rolls/hooks/use-film-rolls';
import type { RollFormSlots } from '#/features/film-rolls/hooks/use-roll-fields';

export function AddFilmRollForm({
  filmStockId,
  ...slots
}: { filmStockId?: string } & RollFormSlots) {
  const controller = useRollForm(filmStockId);
  return <FilmRollForm controller={controller} {...slots} />;
}
