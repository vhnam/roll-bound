'use client';

import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';

import { type FilmRollDiscardState } from '#/features/film-rolls/hooks/use-film-roll-discard';

import { InputField } from '#/shared/components/form/input-field';

export function FilmRollDiscardButton({
  discard,
}: {
  discard: FilmRollDiscardState;
}) {
  const translate = useTranslations('filmRolls.discard');
  return (
    <Button
      variant="outline"
      disabled={discard.pending || discard.uncertain || discard.editing}
      onClick={() =>
        discard.canDiscard ? discard.setEditing(true) : void discard.save()
      }
    >
      {discard.canDiscard ? translate('discard') : translate('returnToStock')}
    </Button>
  );
}

/** The discard form and its notices; nothing until there is something to show. */
export function FilmRollDiscardPanel({
  discard,
}: {
  discard: FilmRollDiscardState;
}) {
  const translate = useTranslations('filmRolls.discard');
  const { form, editing, pending, uncertain, error } = discard;
  if (!editing && !error && !uncertain) return null;
  return (
    <div className="space-y-3">
      {editing && (
        <form
          onSubmit={form.handleSubmit(({ reason }) => discard.save(reason))}
          className="w-full max-w-xl space-y-3 rounded-md border p-4"
        >
          <h2 className="font-heading text-lg">{translate('discard')}</h2>
          <InputField
            control={form.control}
            name="reason"
            label={translate('reason')}
            maxLength={2000}
          />
          <Button type="submit" disabled={pending || uncertain}>
            {pending ? translate('saving') : translate('save')}
          </Button>{' '}
          <Button
            type="button"
            variant="outline"
            disabled={pending || uncertain}
            onClick={() => discard.setEditing(false)}
          >
            {translate('cancel')}
          </Button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {uncertain && (
        <Button onClick={() => void discard.check()}>
          {translate('checkSave')}
        </Button>
      )}
    </div>
  );
}
