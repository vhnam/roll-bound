'use client';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import type { RollFormSlots } from '#/features/film-rolls/hooks/use-film-rolls';

export function AddFilmRollForm(
  props: { filmStockId?: string; resumeRoll?: boolean } & RollFormSlots
) {
  return <FilmRollForm {...props} />;
}
