'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import type { Camera, FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { toast } from '@roll-bound/ui/components/toast';

import { useOptionText } from '#/features/film-rolls/hooks/use-option-text';
import { lensOptions } from '#/features/film-rolls/lib/lens-options';
import { lensesQuery } from '#/features/gear/lenses/queries';

import { CheckboxField } from '#/shared/components/form/checkbox-field';
import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';
import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { apiRequest } from '#/shared/lib/api-client';

/** Sets the lenses of a roll that is loaded in an interchangeable camera. */
export function FilmRollLenses({
  roll,
  camera,
}: {
  roll: FilmRoll;
  camera: Camera;
}) {
  const translate = useTranslations('filmRolls.loading');
  const errorMessage = useErrorMessage();
  const saveMessages = useSaveMessages();
  const optionText = useOptionText();
  const queryClient = useQueryClient();
  const lenses = useQuery(lensesQuery);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const form = useForm({
    defaultValues: { lensIds: [] as string[], showOtherMounts: false },
  });
  const showOtherMounts = useWatch({
    control: form.control,
    name: 'showOtherMounts',
  });
  const lensIds = useWatch({ control: form.control, name: 'lensIds' });
  const choice = lensOptions(
    lenses.data ?? [],
    camera,
    showOtherMounts,
    optionText.lens,
    lensIds
  );
  const action = useConfirmedAction({
    version: roll.version,
    read: () => apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`),
  });

  function begin() {
    form.reset({
      lensIds: roll.loading?.lenses.map((lens) => lens.id) ?? [],
      showOtherMounts: false,
    });
    setError('');
    setEditing(true);
  }
  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    await queryClient.invalidateQueries({ queryKey: lensesQuery.queryKey });
  }
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      await refresh();
      setEditing(false);
      toast.add({ title: translate('lensChanged'), type: 'success' });
    } else if (result.outcome === 'changed') {
      await refresh();
      setError(translate('changed'));
    } else if (result.outcome === 'refused') {
      // A refused lens may be gone, so the next list must not keep it chosen.
      form.setValue('lensIds', []);
      await refresh();
      setError(saveMessages.refused(errorMessage(result.error)).text);
    } else setError(translate('unconfirmed'));
  }
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(async (values) => {
      setError('');
      await conclude(
        await action.run(
          () =>
            apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
              method: 'POST',
              body: {
                action: 'changeLenses',
                expectedVersion: roll.version,
                lensIds: values.lensIds,
              },
            }),
          (latest) =>
            latest.loading?.lenses.map((lens) => lens.id).join() ===
            values.lensIds.join()
        )
      );
    })(event);

  if (!editing)
    return (
      <Button variant="outline" className="mt-4" onClick={begin}>
        {translate('changeLens')}
      </Button>
    );
  return (
    <form onSubmit={submit} className="mt-4 w-full max-w-xl space-y-3">
      {choice.options.length > 0 && (
        <CheckboxGroupField
          control={form.control}
          name="lensIds"
          search={{
            label: translate('searchLenses'),
            selected: (count) => translate('lensesSelected', { count }),
            empty: translate('noLensFound'),
          }}
          label={translate('lens')}
          options={choice.options}
          description={choice.matches > 0 ? translate('mountHelp') : undefined}
        />
      )}
      {lenses.isPending && (
        <p className="text-xs text-muted-foreground">
          {translate('loadingLenses')}
        </p>
      )}
      {lenses.isError && !lenses.data && (
        <div role="alert" className="flex items-center gap-2 text-xs">
          {translate('lensesFailed')}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={lenses.isFetching}
            onClick={() => void lenses.refetch()}
          >
            {translate('retry')}
          </Button>
        </div>
      )}
      {lenses.data && camera.mountId && choice.matches === 0 && (
        <p className="text-xs text-muted-foreground">
          {translate('noLensForMount')}
        </p>
      )}
      {camera.mountId && choice.others > 0 && (
        <CheckboxField
          control={form.control}
          name="showOtherMounts"
          label={translate('showOtherMounts')}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {action.uncertain && (
        <Button
          type="button"
          onClick={async () => conclude(await action.check())}
        >
          {translate('checkSave')}
        </Button>
      )}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setEditing(false)}
        >
          {translate('cancel')}
        </Button>
        <Button
          type="submit"
          disabled={!lenses.data || action.pending || action.uncertain}
        >
          {action.pending ? translate('saving') : translate('saveLens')}
        </Button>
      </div>
    </form>
  );
}
