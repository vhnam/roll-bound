'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { FILM_PROCESSES, type FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { Input } from '@roll-bound/ui/components/input';
import { RichTextView } from '@roll-bound/ui/composed/rich-text-editor';

import {
  useRoll,
  useRollDelete,
  useRollForm,
  useRollList,
} from '#/features/film-rolls/hooks/use-film-rolls';

import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SaveConflictNotice } from '#/shared/components/form/save-conflict';
import { SelectField } from '#/shared/components/form/select-field';

const title = (roll: FilmRoll) =>
  `${roll.stock.brand} ${roll.stock.name} · ${roll.format}`;
export function RollList() {
  const { rolls, search, setSearch, isLoading, isError } = useRollList();
  const added = new Set((useSearchParams().get('added') ?? '').split(','));
  return (
    <main className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Film rolls</h1>
        <Button nativeButton={false} render={<Link href="/film/rolls/new" />}>
          Add rolls
        </Button>
      </header>
      <Input
        aria-label="Search film rolls"
        placeholder="Stock or short ID"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {isLoading && <p>Loading rolls…</p>}
      {isError && <p>Could not load rolls.</p>}
      <div className="rounded-md border">
        {rolls?.map((roll) => (
          <div key={roll.id} className="flex justify-between border-b p-4">
            <Link href={`/film/rolls/${roll.id}`}>
              {title(roll)} · {roll.shortId}
            </Link>
            <span>
              {added.has(roll.id) && 'Added · '}
              {roll.stock.status === 'archived' ? 'Stock archived · ' : ''}In
              stock
            </span>
            <RollDelete roll={roll} />
          </div>
        ))}
        {rolls?.length === 0 && <p className="p-4">No rolls found.</p>}
      </div>
    </main>
  );
}
export function RollForm({ existing }: { existing?: FilmRoll }) {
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
  } = useRollForm(existing);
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
      {existing && <RollDelete roll={existing} leaveAfter />}
    </main>
  );
}
function RollDelete({
  roll,
  leaveAfter = false,
}: {
  roll: FilmRoll;
  leaveAfter?: boolean;
}) {
  const deletion = useRollDelete(roll, leaveAfter);
  return (
    <div>
      <Button
        variant="destructive"
        type="button"
        disabled={deletion.pending}
        onClick={deletion.remove}
      >
        Delete
      </Button>
      {deletion.uncertain && (
        <Button
          type="button"
          variant="outline"
          disabled={deletion.pending}
          onClick={deletion.checkAgain}
        >
          Check again
        </Button>
      )}
      {deletion.notice && <p role="alert">{deletion.notice}</p>}
    </div>
  );
}
export function RollScreen({
  id,
  edit = false,
}: {
  id: string;
  edit?: boolean;
}) {
  const query = useRoll(id);
  if (query.isLoading) return <p>Loading roll…</p>;
  if (!query.data) return <p>Roll not found.</p>;
  const roll = query.data;
  if (edit) return <RollForm existing={roll} />;
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">{title(roll)}</h1>
      <p>
        {roll.shortId} · In stock{' '}
        {roll.stock.status === 'archived' && '· Stock archived'}
      </p>
      <Link href={`/film/stocks/${roll.stock.id}`}>View film stock</Link>
      <dl className="grid max-w-xl grid-cols-2 gap-3 rounded-md border p-4">
        <dt>Exposure capacity</dt>
        <dd>{roll.exposureCapacity ?? 'Not recorded'}</dd>
        <dt>Date received</dt>
        <dd>{roll.receivedDate ?? 'Not recorded'}</dd>
        <dt>Where you got it</dt>
        <dd>{roll.source ?? 'Not recorded'}</dd>
        <dt>Price per roll</dt>
        <dd>
          {roll.purchasePrice
            ? `${roll.purchasePrice.amount} ${roll.purchasePrice.currency}`
            : 'Not recorded'}
        </dd>
        <dt>Expiry</dt>
        <dd>
          {roll.expiryYear
            ? `${roll.expiryMonth ? `${String(roll.expiryMonth).padStart(2, '0')}/` : ''}${roll.expiryYear}`
            : 'Not recorded'}
        </dd>
        <dt>Shooting ISO</dt>
        <dd>{roll.shootingIso ?? 'Not recorded'}</dd>
        <dt>Development process</dt>
        <dd>{roll.process ?? 'Not recorded'}</dd>
        <dt>Notes</dt>
        <dd className="whitespace-pre-wrap">
          {roll.notes ? <RichTextView value={roll.notes} /> : 'Not recorded'}
        </dd>
      </dl>
      <div className="flex gap-3">
        <Button
          nativeButton={false}
          render={<Link href={`/film/rolls/${id}/edit`} />}
        >
          Edit
        </Button>
        <RollDelete roll={roll} leaveAfter />
      </div>
    </main>
  );
}
