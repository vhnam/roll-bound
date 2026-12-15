'use client';

import { Button } from '@roll-bound/ui/components/button';

import { type FilmRollDiscardState } from '#/features/film-rolls/hooks/use-film-roll-discard';

import { InputField } from '#/shared/components/form/input-field';

export function FilmRollDiscardButton({
  discard,
}: {
  discard: FilmRollDiscardState;
}) {
  return (
    <Button
      variant="outline"
      disabled={discard.pending || discard.uncertain || discard.editing}
      onClick={() =>
        discard.canDiscard ? discard.setEditing(true) : void discard.save()
      }
    >
      {discard.canDiscard ? 'Discard roll' : 'Return to stock'}
    </Button>
  );
}

/** The discard form and its notices; nothing until there is something to show. */
export function FilmRollDiscardPanel({
  discard,
}: {
  discard: FilmRollDiscardState;
}) {
  const { form, editing, pending, uncertain, error } = discard;
  if (!editing && !error && !uncertain) return null;
  return (
    <div className="space-y-3">
      {editing && (
        <form
          onSubmit={form.handleSubmit(({ reason }) => discard.save(reason))}
          className="w-full max-w-xl space-y-3 rounded-md border p-4"
        >
          <h2 className="font-heading text-lg">Discard roll</h2>
          <InputField
            control={form.control}
            name="reason"
            label="Reason"
            maxLength={2000}
          />
          <Button type="submit" disabled={pending || uncertain}>
            {pending ? 'Saving…' : 'Save discard'}
          </Button>{' '}
          <Button
            type="button"
            variant="outline"
            disabled={pending || uncertain}
            onClick={() => discard.setEditing(false)}
          >
            Cancel
          </Button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {uncertain && (
        <Button onClick={() => void discard.check(discard.submittedReason)}>
          Check save
        </Button>
      )}
    </div>
  );
}
