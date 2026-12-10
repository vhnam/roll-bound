import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { gearTitle } from '@/features/gear/common';
import {
  type Lens,
  lensQuery,
  useDeleteLensMutation,
} from '@/features/gear/lenses/queries';
import { ApiError, isNotFound, isRefusal } from '@/shared/lib/api-client';
import { ERROR_CODES } from '@roll-bound/contracts';

// deleting: the request and the automatic check after it; the dialog can't close.
// checking: Check again; the dialog can close.
export type DeletePhase = 'confirm' | 'deleting' | 'checking' | 'notConfirmed';

type DeleteOptions = { onDeleted: (lens: Lens) => void };

/** The delete dialog of a lens (spec: Deleting gear). */
export function useDeleteLens({ onDeleted }: DeleteOptions) {
  const { mutateAsync: deleteLens } = useDeleteLensMutation();
  const queryClient = useQueryClient();
  // Kept after closing, so the dialog keeps its text while it animates out.
  const [target, setTarget] = useState<Lens | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<DeletePhase>('confirm');
  const [isBlocked, setIsBlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function open(lens: Lens) {
    setTarget(lens);
    setIsOpen(true);
    setPhase('confirm');
    setIsBlocked(!lens.canDelete);
    setNotice(null);
  }

  function close() {
    if (phase !== 'deleting') setIsOpen(false);
  }

  function finish(lens: Lens) {
    setIsOpen(false);
    onDeleted(lens);
  }

  // Reads the item: gone is deleted, a newer version is a change on another
  // device, the same version proves nothing.
  async function check(lens: Lens) {
    try {
      const latest = await queryClient.fetchQuery(lensQuery(lens.id));
      if (latest.version === lens.version) {
        setPhase('notConfirmed');
        setNotice(
          `Couldn't confirm whether ${gearTitle(lens)} was deleted. It may still be deleted.`
        );
      } else {
        setTarget(latest);
        setIsBlocked(!latest.canDelete);
        setPhase('confirm');
        setNotice(
          'This lens was changed on another device. Check it, then press Delete again.'
        );
      }
    } catch (error) {
      if (isNotFound(error)) {
        finish(lens);
        return;
      }
      setPhase('notConfirmed');
      setNotice(
        `Couldn't confirm whether ${gearTitle(lens)} was deleted. It may still be deleted.`
      );
    }
  }

  async function confirm() {
    if (!target || !isOpen || phase === 'deleting') return;
    const lens = target;
    setPhase('deleting');
    setNotice(null);
    try {
      await deleteLens(lens);
      finish(lens);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === ERROR_CODES.GEAR_HAS_HISTORY
      ) {
        setIsBlocked(true);
        setPhase('confirm');
      } else if (isRefusal(error)) {
        setNotice(`Couldn't delete ${gearTitle(lens)}. Try again.`);
        setPhase('confirm');
      } else {
        await check(lens);
      }
    }
  }

  async function checkAgain() {
    if (!target) return;
    setPhase('checking');
    await check(target);
  }

  return {
    target,
    isOpen,
    phase,
    isBlocked,
    notice,
    open,
    close,
    confirm,
    checkAgain,
  };
}

export type LensDeletion = ReturnType<typeof useDeleteLens>;
