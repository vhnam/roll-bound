import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  FILM_ROLL_ACTIONS_BY_STATUS,
  type FilmRoll,
} from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';
import { todayIsoDate } from '@roll-bound/ui/lib/iso-date';

import { apiRequest, isRefusal } from '#/shared/lib/api-client';

export function useFilmRollDiscard(roll: FilmRoll) {
  const queryClient = useQueryClient();
  const form = useForm({ defaultValues: { reason: '' } });
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const [submittedReason, setSubmittedReason] = useState('');
  const canDiscard = (
    FILM_ROLL_ACTIONS_BY_STATUS[roll.status] as readonly string[]
  ).includes('discard');
  async function finish() {
    setUncertain(false);
    setEditing(false);
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    await queryClient.invalidateQueries({ queryKey: ['cameras'] });
  }
  function saved() {
    toast.add({
      title: canDiscard ? 'Roll discarded.' : 'Roll returned to stock.',
      type: 'success',
    });
  }
  async function check(reason: string) {
    try {
      const latest = await apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`);
      const matched =
        latest.version === roll.version + 1 &&
        (canDiscard
          ? latest.status === 'discarded' && latest.notes?.endsWith(reason)
          : latest.status === 'inStock');
      if (matched) {
        await finish();
        saved();
        return;
      }
      if (latest.version !== roll.version) {
        await finish();
        setError('This roll changed elsewhere. Review it before trying again.');
        return;
      }
    } catch {
      /* The write is still unconfirmed. */
    }
    setUncertain(true);
    setError('The save could not be confirmed. Check again before retrying.');
  }
  async function save(reason = '') {
    if (canDiscard && !reason.trim()) {
      setError('Enter a reason.');
      return;
    }
    setError('');
    setPending(true);
    setSubmittedReason(reason.trim());
    try {
      await apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
        method: 'POST',
        body: canDiscard
          ? {
              action: 'discard',
              expectedVersion: roll.version,
              reason: reason.trim(),
              unloadedDate: todayIsoDate(),
            }
          : { action: 'returnToStock', expectedVersion: roll.version },
      });
      await finish();
      saved();
    } catch (failure) {
      if (isRefusal(failure)) setError(failure.message);
      else await check(reason.trim());
    } finally {
      setPending(false);
    }
  }
  return {
    form,
    editing,
    setEditing,
    pending,
    error,
    uncertain,
    canDiscard,
    submittedReason,
    save,
    check,
  };
}

export type FilmRollDiscardState = ReturnType<typeof useFilmRollDiscard>;
