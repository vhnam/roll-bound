'use client';

import Link from 'next/link';

import { FILM_PROCESSES, type FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import { FilmRollDelete } from '#/features/film-rolls/components/film-roll-delete';
import { useRollForm } from '#/features/film-rolls/hooks/use-film-rolls';

import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SaveConflictNotice } from '#/shared/components/form/save-conflict';
import { SelectField } from '#/shared/components/form/select-field';

export function FilmRollForm({
  existing,
  filmStockId,
}: {
  existing?: FilmRoll;
  filmStockId?: string;
}) {
  const {
    form,
    stocks,
    selected,
    formats,
    submit,
    error,
    edit,
    unconfirmed,
    saving,
    markIsoEdited,
    idConflict,
    resetIds,
    recoveryIds,
    startNewBatch,
  } = useRollForm(existing, filmStockId);
  return (
    <main className="space-y-5">
      <h1 className="text-2xl font-semibold">
        {existing ? 'Edit roll' : 'Add rolls'}
      </h1>
      <LeaveGuard
        when={form.formState.isDirty || unconfirmed}
        isUnconfirmed={unconfirmed}
      />
      {existing && <SaveConflictNotice edit={edit} />}
      <form onSubmit={submit} className="max-w-2xl space-y-5">
        <fieldset
          disabled={
            (!existing && unconfirmed) ||
            saving ||
            (!!existing && edit.isBlocked)
          }
          className="space-y-5"
        >
          {existing?.loading && (
            <section className="space-y-3">
              <h2>Loading</h2>
              <p>Camera: {existing.loading.cameraTitle}</p>
              <InputField
                control={form.control}
                name="loadedDate"
                label="Loaded date"
                type="date"
              />
              {!existing.loading.open && (
                <>
                  <InputField
                    control={form.control}
                    name="unloadedDate"
                    label="Unloaded date"
                    type="date"
                  />
                  <InputField
                    control={form.control}
                    name="exposedFrames"
                    label="Exposed frames"
                    type="number"
                  />
                  <InputField
                    control={form.control}
                    name="shootingNotes"
                    label="Shooting notes"
                  />
                </>
              )}
            </section>
          )}
          <SelectField
            control={form.control}
            name="filmStockId"
            label="Film stock"
            options={(stocks.data ?? [])
              .filter(
                (stock) =>
                  stock.status === 'active' ||
                  stock.id === existing?.filmStockId
              )
              .map((stock) => ({
                value: stock.id,
                label: `${stock.brand} ${stock.name}${stock.status === 'archived' ? ' (Archived)' : stock.scope === 'personal' ? ' (Mine)' : ''}`,
              }))}
          />
          <SelectField
            control={form.control}
            name="format"
            label="Format"
            options={[
              ...formats.map((format) => ({
                value: format,
                label: format === '135' ? '135 (35 mm)' : format,
              })),
              ...(existing &&
              selected?.id === existing.filmStockId &&
              !(formats as readonly string[]).includes(existing.format)
                ? [
                    {
                      value: existing.format,
                      label: existing.format,
                      hidden: true,
                    },
                  ]
                : []),
            ]}
          />
          <InputField
            control={form.control}
            name="exposureCapacity"
            label="Exposure capacity"
            type="number"
            min="1"
            max="999"
            description={
              form.watch('format') === '120'
                ? 'The number of exposures depends on the camera or film back.'
                : undefined
            }
          />
          {form.watch('format') === '135' && (
            <div className="flex gap-2" aria-label="Common exposure capacities">
              {[12, 24, 27, 36].map((capacity) => (
                <Button
                  key={capacity}
                  type="button"
                  variant="outline"
                  onClick={() =>
                    form.setValue('exposureCapacity', String(capacity), {
                      shouldDirty: true,
                    })
                  }
                >
                  {capacity}
                </Button>
              ))}
            </div>
          )}
          <InputField
            control={form.control}
            name="receivedDate"
            label="Date received"
            type="date"
          />
          <InputField
            control={form.control}
            name="source"
            label="Where you got it"
          />
          <InputField
            control={form.control}
            name="amount"
            label="Price per roll"
          />
          <InputField control={form.control} name="currency" label="Currency" />
          <InputField
            control={form.control}
            name="expiryYear"
            label="Expiry year"
            type="number"
          />
          <InputField
            control={form.control}
            name="expiryMonth"
            label="Expiry month"
            type="number"
            min="1"
            max="12"
          />
          <SelectField
            control={form.control}
            name="process"
            label="Development process"
            options={[
              { value: null, label: 'Not recorded' },
              ...FILM_PROCESSES.map((value) => ({ value, label: value })),
            ]}
          />
          <InputField
            control={form.control}
            name="shootingIso"
            onChange={markIsoEdited}
            label="Shooting ISO"
            type="number"
            min="1"
            max="25600"
          />
          <RichTextField
            control={form.control}
            name="notes"
            label="Notes"
            description="Record any notes about this roll."
            maxLength={2000}
          />
          {!existing && (
            <InputField
              control={form.control}
              name="quantity"
              label="Quantity"
              type="number"
              min="1"
              max="100"
            />
          )}
          {selected?.formats.length === 0 && (
            <p>Choose a format in this stock's family.</p>
          )}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {idConflict && (
          <Button type="button" variant="outline" onClick={resetIds}>
            Generate new IDs
          </Button>
        )}
        {recoveryIds.length > 0 && (
          <div>
            <p>Check each roll in a new tab:</p>
            <ul>
              {recoveryIds.map((id) => (
                <li key={id}>
                  <Link href={`/film/rolls/${id}`} target="_blank">
                    {id}
                  </Link>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" onClick={startNewBatch}>
              Start a new batch
            </Button>
          </div>
        )}

        <Button type="submit" disabled={saving || idConflict}>
          {unconfirmed && !existing
            ? 'Check save'
            : existing
              ? 'Save changes'
              : 'Add rolls'}
        </Button>
      </form>
      {existing && <FilmRollDelete roll={existing} leaveAfter />}
    </main>
  );
}
