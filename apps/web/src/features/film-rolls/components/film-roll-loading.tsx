'use client';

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
  if (roll.status !== 'inStock' && roll.status !== 'loaded') return null;
  return (
    <Button
      variant="outline"
      disabled={loading.editing}
      onClick={loading.begin}
    >
      {roll.status === 'inStock' ? 'Load roll' : 'Unload roll'}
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
        {isLoad ? 'Load roll' : 'Unload roll'}
      </h2>
      {isLoad ? (
        <>
          <SelectField
            control={loading.form.control}
            name="cameraId"
            label="Camera"
            options={loading.options}
          />
          {loading.lensChoice && (
            <>
              <SelectField
                control={loading.form.control}
                name="lensId"
                label="Lens (optional)"
                options={[
                  { value: null, label: 'No lens' },
                  ...loading.lensChoice.options,
                ]}
                placeholder={
                  loading.lenses.isPending ? 'Loading lenses…' : 'No lens'
                }
                disabled={!loading.lenses.data}
                description={
                  loading.lensChoice.matches > 0 &&
                  'The same mount usually fits, but autofocus, metering, aperture control and rangefinder coupling can still differ.'
                }
              />
              {loading.lenses.isError && !loading.lenses.data && (
                <div role="alert" className="flex items-center gap-2 text-xs">
                  Could not load your lenses.
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loading.lenses.isFetching}
                    onClick={() => void loading.lenses.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              )}
              {loading.lenses.data &&
                loading.selectedCamera?.mountId &&
                loading.lensChoice.matches === 0 && (
                  <p className="text-xs text-muted-foreground">
                    No lens with this mount.
                  </p>
                )}
              {loading.selectedCamera?.mountId &&
                loading.lensChoice.others > 0 && (
                  <CheckboxField
                    control={loading.form.control}
                    name="showOtherMounts"
                    label="Show lenses with other mounts"
                    onValueChange={loading.keepChosenLens}
                  />
                )}
            </>
          )}
          {loading.needsBackConfirmation && (
            <CheckboxField
              control={loading.form.control}
              name="backFormatConfirmed"
              label={`I confirmed the camera back accepts ${roll.format} film`}
            />
          )}
          <DatePickerField
            control={loading.form.control}
            name="loadedDate"
            label="Loaded date"
            maxDate={today}
          />
          <InputField
            control={loading.form.control}
            name="shootingIso"
            label="Shooting ISO"
            type="number"
          />
        </>
      ) : (
        <>
          <DatePickerField
            control={loading.form.control}
            name="unloadedDate"
            label="Unloaded date"
            maxDate={today}
          />
          <InputField
            control={loading.form.control}
            name="exposedFrames"
            label="Exposed frames"
            type="number"
          />
          <InputField
            control={loading.form.control}
            name="shootingNotes"
            label="Shooting notes"
          />
        </>
      )}
      {loading.error && <p role="alert">{loading.error}</p>}
      {loading.uncertain && (
        <Button type="button" onClick={loading.check}>
          Check save
        </Button>
      )}
      <Button type="submit" disabled={loading.pending || loading.uncertain}>
        {loading.pending
          ? 'Saving…'
          : isLoad
            ? 'Save loading'
            : 'Save unloading'}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => loading.setEditing(false)}
      >
        Cancel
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
