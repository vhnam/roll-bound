'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  FILM_ROLL_ACTIONS_BY_STATUS,
  type FilmRoll,
} from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import { InputField } from '#/shared/components/form/input-field';
import { apiRequest, isRefusal } from '#/shared/lib/api-client';

export function FilmRollDiscard({ roll }: { roll: FilmRoll }) {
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
            }
          : { action: 'returnToStock', expectedVersion: roll.version },
      });
      await finish();
    } catch (failure) {
      if (isRefusal(failure)) setError(failure.message);
      else await check(reason.trim());
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="space-y-3">
      {editing ? (
        <form
          onSubmit={form.handleSubmit(({ reason }) => save(reason))}
          className="max-w-xl space-y-3"
        >
          <InputField
            control={form.control}
            name="reason"
            label="Reason"
            maxLength={2000}
          />
          <Button type="submit" disabled={pending || uncertain}>
            Save discard
          </Button>{' '}
          <Button
            type="button"
            variant="outline"
            disabled={pending || uncertain}
            onClick={() => setEditing(false)}
          >
            Cancel
          </Button>
        </form>
      ) : (
        <Button
          disabled={pending || uncertain}
          onClick={() => (canDiscard ? setEditing(true) : void save())}
        >
          {canDiscard ? 'Discard roll' : 'Return to stock'}
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
      {uncertain && (
        <Button onClick={() => void check(submittedReason)}>Check save</Button>
      )}
    </div>
  );
}
