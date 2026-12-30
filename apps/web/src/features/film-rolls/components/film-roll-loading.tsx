'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { NewCameraNotice } from '#/features/film-rolls/components/new-camera-notice';
import { useFilmRollLoading } from '#/features/film-rolls/hooks/use-film-roll-loading';
import { addCameraOption } from '#/features/film-rolls/lib/add-camera-option';

import { CheckboxField } from '#/shared/components/form/checkbox-field';
import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SelectField } from '#/shared/components/form/select-field';
import { useLabels } from '#/shared/hooks/use-labels';

type LoadingState = ReturnType<typeof useFilmRollLoading>;

export function FilmRollLoadingButton({
  roll,
  loading,
}: {
  roll: FilmRoll;
  loading: LoadingState;
}) {
  const translate = useTranslations('filmRolls.loading');
  if (roll.status !== 'inStock' && roll.status !== 'loaded') return null;
  return (
    <Button
      variant="outline"
      disabled={loading.editing}
      onClick={loading.begin}
    >
      {roll.status === 'inStock' ? translate('load') : translate('unload')}
    </Button>
  );
}

export function FilmRollLoadingForm({
  roll,
  loading,
}: {
  roll: FilmRoll;
  loading: LoadingState;
}) {
  const translate = useTranslations('filmRolls.loading');
  const formText = useTranslations('filmRolls.form');
  const labels = useLabels();
  const [today] = useState(todayIsoDate);
  if (roll.status !== 'inStock' && roll.status !== 'loaded') return null;
  if (!loading.editing) return null;
  const isLoad = roll.status === 'inStock';
  return (
    <form
      onSubmit={loading.submit}
      className="w-full max-w-xl space-y-3 rounded-md border p-4"
    >
      <h2 className="font-heading text-lg">
        {isLoad ? translate('load') : translate('unload')}
      </h2>
      {isLoad ? (
        <>
          <SelectField
            control={loading.form.control}
            name="cameraId"
            label={translate('camera')}
            options={[
              ...loading.options,
              addCameraOption(translate('addCamera'), loading.addCamera),
            ]}
            onValueChange={() => loading.changeCamera()}
          />
          <NewCameraNotice
            unavailableCamera={loading.unavailableCamera}
            retryCamera={loading.retryCamera}
          />
          {loading.lensChoice && (
            <>
              {loading.lensChoice.options.length > 0 && (
                <CheckboxGroupField
                  control={loading.form.control}
                  name="lensIds"
                  search={{
                    label: translate('searchLenses'),
                    selected: (count) => translate('lensesSelected', { count }),
                    empty: translate('noLensFound'),
                  }}
                  label={translate('lens')}
                  options={loading.lensChoice.options}
                  description={
                    loading.lensChoice.matches > 0
                      ? translate('mountHelp')
                      : undefined
                  }
                />
              )}
              {loading.lenses.isPending && (
                <p className="text-xs text-muted-foreground">
                  {translate('loadingLenses')}
                </p>
              )}
              {loading.lenses.isError && !loading.lenses.data && (
                <div role="alert" className="flex items-center gap-2 text-xs">
                  {translate('lensesFailed')}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loading.lenses.isFetching}
                    onClick={() => void loading.lenses.refetch()}
                  >
                    {translate('retry')}
                  </Button>
                </div>
              )}
              {loading.lenses.data &&
                loading.selectedCamera?.mountId &&
                loading.lensChoice.matches === 0 && (
                  <p className="text-xs text-muted-foreground">
                    {translate('noLensForMount')}
                  </p>
                )}
              {loading.selectedCamera?.mountId &&
                loading.lensChoice.others > 0 && (
                  <CheckboxField
                    control={loading.form.control}
                    name="showOtherMounts"
                    label={translate('showOtherMounts')}
                  />
                )}
            </>
          )}
          {loading.needsBackConfirmation && (
            <CheckboxField
              control={loading.form.control}
              name="backFormatConfirmed"
              label={translate('backConfirmed', {
                format: labels.rollFormat(roll.format),
              })}
            />
          )}
          <DatePickerField
            control={loading.form.control}
            name="loadedDate"
            label={translate('loadedDate')}
            maxDate={today}
          />
          <InputField
            control={loading.form.control}
            name="shootingIso"
            label={translate('shootingIso')}
            type="number"
          />
        </>
      ) : (
        <>
          <DatePickerField
            control={loading.form.control}
            name="unloadedDate"
            label={translate('unloadedDate')}
            maxDate={today}
          />
          <InputField
            control={loading.form.control}
            name="exposedFrames"
            label={translate('exposedFrames')}
            type="number"
          />
          <RichTextField
            control={loading.form.control}
            name="shootingNotes"
            label={translate('shootingNotes')}
            description={formText('notesHelp')}
            maxLength={1000}
            variant="notes"
          />
        </>
      )}
      {loading.error && <p role="alert">{loading.error}</p>}
      {loading.uncertain && (
        <Button type="button" onClick={loading.check}>
          {translate('checkSave')}
        </Button>
      )}
      <Button type="submit" disabled={loading.pending || loading.uncertain}>
        {loading.pending
          ? translate('saving')
          : isLoad
            ? translate('saveLoading')
            : translate('saveUnloading')}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => loading.setEditing(false)}
      >
        {translate('cancel')}
      </Button>
    </form>
  );
}

/** The load or unload button that turns into its form, for screens without a header. */
export function FilmRollLoading({ roll }: { roll: FilmRoll }) {
  const loading = useFilmRollLoading(roll);
  return loading.editing ? (
    <FilmRollLoadingForm roll={roll} loading={loading} />
  ) : (
    <FilmRollLoadingButton roll={roll} loading={loading} />
  );
}
