import { Suspense } from 'react';

import { FilmRollList } from '#/features/film-rolls';
export default function FilmRollsPage() {
  return (
    <Suspense>
      <FilmRollList />
    </Suspense>
  );
}
