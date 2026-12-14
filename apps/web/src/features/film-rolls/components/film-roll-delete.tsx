'use client';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import { useRollDelete } from '#/features/film-rolls/hooks/use-film-rolls';

export function FilmRollDelete({
  roll,
  leaveAfter = false,
}: {
  roll: FilmRoll;
  leaveAfter?: boolean;
}) {
  const deletion = useRollDelete(roll, leaveAfter);
  return (
    <div>
      <Button
        variant="destructive"
        type="button"
        disabled={deletion.pending}
        onClick={deletion.remove}
      >
        Delete
      </Button>
      {deletion.uncertain && (
        <Button
          type="button"
          variant="outline"
          disabled={deletion.pending}
          onClick={deletion.checkAgain}
        >
          Check again
        </Button>
      )}
      {deletion.notice && <p role="alert">{deletion.notice}</p>}
    </div>
  );
}
