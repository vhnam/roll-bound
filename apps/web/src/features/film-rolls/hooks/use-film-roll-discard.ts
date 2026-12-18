import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  FILM_ROLL_ACTIONS_BY_STATUS,
  type FilmRoll,
} from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { camerasQuery } from '#/features/gear/cameras/queries';

import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { apiRequest } from '#/shared/lib/api-client';

export function useFilmRollDiscard(roll: FilmRoll) {
  const translate = useTranslations('filmRolls.discard');
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const form = useForm({ defaultValues: { reason: '' } });
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const action = useConfirmedAction({
    version: roll.version,
    read: () => apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`),
  });
  const [submittedReason, setSubmittedReason] = useState('');
  const canDiscard = (
    FILM_ROLL_ACTIONS_BY_STATUS[roll.status] as readonly string[]
  ).includes('discard');
  async function finish() {
    setEditing(false);
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    await queryClient.invalidateQueries({ queryKey: camerasQuery.queryKey });
  }
  function saved() {
    toast.add({
      title: canDiscard ? translate('discarded') : translate('returned'),
      type: 'success',
    });
  }
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      await finish();
      saved();
    } else if (result.outcome === 'changed') {
      await finish();
      setError(translate('changed'));
    } else if (result.outcome === 'refused')
      setError(errorMessage(result.error));
    else setError(translate('unconfirmed'));
  }
  async function check() {
    await conclude(await action.check());
  }
  async function save(reason = '') {
    if (canDiscard && !reason.trim()) {
      setError(translate('reasonRequired'));
      return;
    }
    setError('');
    const trimmed = reason.trim();
    setSubmittedReason(trimmed);
    await conclude(
      await action.run(
        () =>
          apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
            method: 'POST',
            body: canDiscard
              ? {
                  action: 'discard',
                  expectedVersion: roll.version,
                  reason: trimmed,
                  unloadedDate: todayIsoDate(),
                }
              : { action: 'returnToStock', expectedVersion: roll.version },
          }),
        (latest) =>
          canDiscard
            ? latest.status === 'discarded' && !!latest.notes?.endsWith(trimmed)
            : latest.status === 'inStock'
      )
    );
  }
  return {
    form,
    editing,
    setEditing,
    pending: action.pending,
    error,
    uncertain: action.uncertain,
    canDiscard,
    submittedReason,
    save,
    check,
  };
}

export type FilmRollDiscardState = ReturnType<typeof useFilmRollDiscard>;
