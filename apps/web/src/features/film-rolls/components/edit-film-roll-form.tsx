'use client';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import { useRoll } from '#/features/film-rolls/hooks/use-film-rolls';

export function EditFilmRollForm({
  id,
  filmStockId,
  resumeRoll,
}: {
  id: string;
  filmStockId?: string;
  resumeRoll?: boolean;
}) {
  const query = useRoll(id);
  if (query.isLoading) return <p>Loading roll…</p>;
  if (!query.data) return <p>Roll not found.</p>;
  return (
    <FilmRollForm
      existing={query.data}
      filmStockId={filmStockId}
      resumeRoll={resumeRoll}
    />
  );
}
