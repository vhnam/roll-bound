'use client';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import { useFilmRollLoading } from '#/features/film-rolls/hooks/use-film-roll-loading';

import { CheckboxField } from '#/shared/components/form/checkbox-field';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';

export function FilmRollLoading({ roll }: { roll: FilmRoll }) {
  const loading = useFilmRollLoading(roll);
  if (roll.status !== 'inStock' && roll.status !== 'loaded') return null;
  const isLoad = roll.status === 'inStock';
  if (!loading.editing)
    return (
      <Button onClick={loading.begin}>
        {isLoad ? 'Load roll' : 'Unload roll'}
      </Button>
    );
  return (
    <form
      onSubmit={loading.submit}
      className="max-w-xl space-y-3 rounded-md border p-4"
    >
      {isLoad ? (
        <>
          <SelectField
            control={loading.form.control}
            name="cameraId"
            label="Camera"
            options={loading.options}
          />
          {loading.needsBackConfirmation && (
            <CheckboxField
              control={loading.form.control}
              name="backFormatConfirmed"
              label={`I confirmed the camera back accepts ${roll.format} film`}
            />
          )}
          <InputField
            control={loading.form.control}
            name="loadedDate"
            label="Loaded date"
            type="date"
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
          <InputField
            control={loading.form.control}
            name="unloadedDate"
            label="Unloaded date"
            type="date"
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
        {isLoad ? 'Save loading' : 'Save unloading'}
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
