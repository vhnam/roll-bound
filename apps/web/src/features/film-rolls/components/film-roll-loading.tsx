'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { useFilmRollLoading } from '#/features/film-rolls/hooks/use-film-roll-loading';

import { CheckboxField } from '#/shared/components/form/checkbox-field';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';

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
              {
                value: 'add-new-camera',
                label: translate('addCamera'),
                onSelect: loading.addCamera,
              },
            ]}
            onValueChange={() => loading.changeCamera()}
          />
          {loading.unavailableCamera && (
            <p role="alert" className="text-xs">
              {translate('cameraUnavailable', {
                camera: loading.unavailableCamera,
              })}
            </p>
          )}
          {loading.retryCamera && (
            <div role="alert" className="flex items-center gap-2 text-xs">
              {translate('camerasFailed')}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loading.retryCamera}
              >
                {translate('retry')}
              </Button>
            </div>
          )}
          {loading.lensChoice && (
            <>
              <SelectField
                control={loading.form.control}
                name="lensId"
                label={translate('lens')}
                options={[
                  { value: null, label: translate('noLens') },
                  ...loading.lensChoice.options,
                ]}
                placeholder={
                  loading.lenses.isPending
                    ? translate('loadingLenses')
                    : translate('noLens')
                }
                disabled={!loading.lenses.data}
                description={
                  loading.lensChoice.matches > 0 && translate('mountHelp')
                }
              />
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
                    onValueChange={loading.keepChosenLens}
                  />
                )}
            </>
          )}
          {loading.needsBackConfirmation && (
            <CheckboxField
              control={loading.form.control}
              name="backFormatConfirmed"
              label={translate('backConfirmed', { format: roll.format })}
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
          <InputField
            control={loading.form.control}
            name="shootingNotes"
            label={translate('shootingNotes')}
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
