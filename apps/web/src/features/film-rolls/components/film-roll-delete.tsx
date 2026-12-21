'use client';

import { useTranslations } from 'next-intl';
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

import { useLabels } from '#/shared/hooks/use-labels';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function FilmRollDelete({
  roll,
  leaveAfter = false,
}: {
  roll: FilmRoll;
  leaveAfter?: boolean;
}) {
  const translate = useTranslations('filmRolls.delete');
  const labels = useLabels();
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
        {translate('delete')}
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !deletion.pending) setOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {translate('title', { title: filmRollTitle(roll, labels) })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {translate('description')}
            </AlertDialogDescription>
            {deletion.notice && (
              <p role="alert" className="text-xs">
                {deletion.notice}
              </p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletion.pending}>
              {deletion.uncertain ? translate('close') : translate('cancel')}
            </AlertDialogCancel>
            {deletion.uncertain ? (
              <Button disabled={deletion.pending} onClick={deletion.checkAgain}>
                {translate('checkAgain')}
              </Button>
            ) : (
              <Button
                variant="destructive"
                disabled={deletion.pending}
                onClick={() => void deletion.remove(true)}
              >
                {deletion.pending ? translate('deleting') : translate('delete')}
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
