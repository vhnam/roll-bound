import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';

import { rollsPath } from '#/features/film-rolls/hooks/use-roll-fields';

import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useLabels } from '#/shared/hooks/use-labels';
import { apiRequest } from '#/shared/lib/api-client';
import { filmRollTitle } from '#/shared/lib/film-roll-title';
import { rollsQuery } from '#/shared/lib/rolls-query';

export function useRollList() {
  return useQuery(rollsQuery);
}
export function useRoll(id: string) {
  return useQuery({
    queryKey: ['film-rolls', id],
    queryFn: () => apiRequest<FilmRoll>(`${rollsPath}/${id}`),
  });
}
export function useRollDelete(roll: FilmRoll, leaveAfter: boolean) {
  const translate = useTranslations('filmRolls');
  const labels = useLabels();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const client = useQueryClient();
  const [target, setTarget] = useState(roll);
  const [notice, setNotice] = useState('');
  const action = useConfirmedAction({
    version: target.version,
    read: () => apiRequest<FilmRoll>(`${rollsPath}/${target.id}`),
    goneMeansSaved: true,
  });
  if (!action.pending && !action.uncertain && roll.version !== target.version)
    setTarget(roll);
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
      if (leaveAfter) router.push('/film/rolls');
    } else if (result.outcome === 'changed') {
      setTarget(result.latest);
      setNotice(translate('deleteChanged'));
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
    } else if (result.outcome === 'refused')
      setNotice(errorMessage(result.error));
    else setNotice(translate('deleteUnconfirmed'));
  }
  // The table still asks with the browser's dialog; the roll screens confirm in their own.
  async function remove(confirmed = false) {
    if (
      !confirmed &&
      !window.confirm(
        translate('deleteConfirm', {
          title: filmRollTitle(target, labels),
        })
      )
    )
      return;
    await conclude(
      await action.run(() =>
        apiRequest(
          `${rollsPath}/${target.id}?expectedVersion=${target.version}`,
          {
            method: 'DELETE',
          }
        )
      )
    );
  }
  async function checkAgain() {
    await conclude(await action.check());
  }
  return {
    remove,
    checkAgain,
    pending: action.pending,
    uncertain: action.uncertain,
    notice,
  };
}
