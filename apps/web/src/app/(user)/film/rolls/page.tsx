import { Suspense } from 'react';

import { RollList } from '#/features/film-rolls/components/film-rolls';
export default function Page() {
  return (
    <Suspense>
      <RollList />
    </Suspense>
  );
}
