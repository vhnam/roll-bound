'use client';

import { useState } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@roll-bound/ui/components/alert-dialog';
import { Button } from '@roll-bound/ui/components/button';

import { useRollDelete } from '#/features/film-rolls/hooks/use-film-rolls';
import { filmRollTitle } from '#/features/film-rolls/lib/film-roll-title';

export function FilmRollDelete({
  roll,
  leaveAfter = false,
}: {
  roll: FilmRoll;
  leaveAfter?: boolean;
}) {
  const deletion = useRollDelete(roll, leaveAfter);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="destructive"
        type="button"
        disabled={deletion.pending}
        onClick={() => setOpen(true)}
      >
        Delete
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !deletion.pending) setOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {filmRollTitle(roll)}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the roll and its details.
            </AlertDialogDescription>
            {deletion.notice && (
              <p role="alert" className="text-xs">
                {deletion.notice}
              </p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletion.pending}>
              {deletion.uncertain ? 'Close' : 'Cancel'}
            </AlertDialogCancel>
            {deletion.uncertain ? (
              <Button disabled={deletion.pending} onClick={deletion.checkAgain}>
                Check again
              </Button>
            ) : (
              <Button
                variant="destructive"
                disabled={deletion.pending}
                onClick={() => void deletion.remove(true)}
              >
                {deletion.pending ? 'Deleting…' : 'Delete'}
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
