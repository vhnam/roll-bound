'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useWatch } from 'react-hook-form';

import {
  FILM_PROCESSES,
  FILM_ROLL_STATUSES,
  type FilmRoll,
} from '@roll-bound/contracts';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldDescription, FieldGroup } from '@roll-bound/ui/components/field';
import { monthName } from '@roll-bound/ui/lib/date';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { FilmRollDelete } from '#/features/film-rolls/components/film-roll-delete';
import {
  ProcessingFields,
  ShootingFields,
} from '#/features/film-rolls/components/film-roll-history-fields';
import {
  type RollFormSlots,
  sectionsFor,
  useRollForm,
} from '#/features/film-rolls/hooks/use-film-rolls';
import { cameraOptions } from '#/features/film-rolls/lib/camera-options';

import { CurrencyField } from '#/shared/components/form/currency-field';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SaveConflictNotice } from '#/shared/components/form/save-conflict';
import { SearchSelectField } from '#/shared/components/form/search-select-field';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';
import { ROLL_STATUS_LABELS } from '#/shared/constants/roll-status-labels';

export function FilmRollForm({
  existing,
  filmStockId,
  resumeRoll,
  Scans,
  LabField,
}: {
  existing?: FilmRoll;
  filmStockId?: string;
  resumeRoll?: boolean;
} & RollFormSlots) {
  const {
    form,
    addFilmStock,
    saveScanDraft,
    saveLabDraft,
    cameras,
    rolls,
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
  } = useRollForm(existing, filmStockId, resumeRoll);
  const [today] = useState(todayIsoDate);
  const format = useWatch({ control: form.control, name: 'format' });
  const status = useWatch({ control: form.control, name: 'status' });
  const exposureCapacity = useWatch({
    control: form.control,
    name: 'exposureCapacity',
  });

  return (
    <>
      <LeaveGuard
        when={form.formState.isDirty || unconfirmed}
        isUnconfirmed={unconfirmed}
      />
      <form onSubmit={submit} className="flex flex-col" noValidate>
        <div className="sticky top-12 z-10 flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b bg-background px-8 py-1">
          <h1 className="min-w-0 flex-1 truncate font-heading text-2xl">
            {existing ? 'Edit roll' : 'Add rolls'}
          </h1>
          <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-3">
            {existing && <FilmRollDelete roll={existing} leaveAfter />}
            <Link
              href={existing ? `/film/rolls/${existing.id}` : '/film/rolls'}
              className={buttonVariants({ variant: 'outline' })}
            >
              Cancel
            </Link>
            <SubmitButton
              label={
                unconfirmed && !existing
                  ? 'Check save'
                  : existing
                    ? 'Save changes'
                    : 'Add rolls'
              }
              isSaving={saving}
              disabled={
                stocks.isPending || idConflict || (!!existing && edit.isBlocked)
              }
            />
          </div>
        </div>
        <div className="space-y-6 p-8 [&_button]:scroll-mt-28 [&_input]:scroll-mt-28 [&_textarea]:scroll-mt-28 **:[[contenteditable=true]]:scroll-mt-28">
          {existing && <SaveConflictNotice edit={edit} />}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <fieldset
            disabled={
              (!existing && unconfirmed) ||
              saving ||
              (!!existing && edit.isBlocked)
            }
            className="space-y-6"
          >
            <Card className="pt-0">
              <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
                Identification
              </h2>
              <CardContent>
                <FieldGroup>
                  <SelectField
                    control={form.control}
                    name="status"
                    label={existing ? 'Status (correction)' : 'Status'}
                    description={
                      existing
                        ? 'Corrects this record. It does not perform an action or fill in its details, apart from the loading record. Use the roll’s actions to record an unload, lab submission or development.'
                        : undefined
                    }
                    options={selectOptions(
                      FILM_ROLL_STATUSES,
                      ROLL_STATUS_LABELS
                    )}
                    onValueChange={() => {
                      if (
                        form.getValues('status') === 'loaded' &&
                        !existing?.loading &&
                        !form.getValues('loadedDate')
                      )
                        form.setValue('loadedDate', todayIsoDate());
                    }}
                  />
                  <div className="grid grid-cols-2 items-start gap-4">
                    <SearchSelectField
                      control={form.control}
                      name="filmStockId"
                      label="Film stock"
                      placeholder="Search film stocks"
                      noMatchText="No matching film stocks."
                      required
                      options={[
                        ...(stocks.data ?? [])
                          .filter(
                            (stock) =>
                              stock.status === 'active' ||
                              stock.id === existing?.filmStockId
                          )
                          .map((stock) => ({
                            value: stock.id,
                            label: `${stock.brand} ${stock.name}${[
                              stock.scope === 'personal' && 'Mine',
                              stock.status === 'archived' && 'Archived',
                            ]
                              .filter(Boolean)
                              .join(', ')
                              .replace(/^(.+)$/, ' ($1)')}`,
                          })),
                        {
                          value: 'add-new-film-stock',
                          label: 'Add new film stock',
                          content: (
                            <span className="flex w-full items-center justify-center border border-input px-3 py-2 font-medium text-popover-foreground group-data-highlighted/action:bg-accent group-data-highlighted/action:text-accent-foreground">
                              Add new film stock
                            </span>
                          ),
                          pinned: true,
                          action: true,
                          onSelect: addFilmStock,
                        },
                      ]}
                    />
                    <SelectField
                      control={form.control}
                      name="format"
                      label="Format"
                      disabled={!selected}
                      description={
                        !selected ? 'Select a film stock first.' : undefined
                      }
                      placeholder={
                        selected
                          ? 'Choose a format'
                          : 'Choose a film stock first'
                      }
                      options={[
                        ...formats.map((format) => ({
                          value: format,
                          label: format === '135' ? '135 (35 mm)' : format,
                        })),
                        ...(existing &&
                        selected?.id === existing.filmStockId &&
                        !(formats as readonly string[]).includes(
                          existing.format
                        )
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
                  </div>
                  <div
                    className={
                      existing
                        ? 'grid gap-4'
                        : 'grid grid-cols-2 items-start gap-4'
                    }
                  >
                    <InputField
                      control={form.control}
                      name="exposureCapacity"
                      label="Exposure capacity"
                      placeholder={format === '135' ? 'e.g. 36' : 'e.g. 12'}
                      type="number"
                      min="1"
                      max="999"
                      description={
                        format === '120'
                          ? 'The number of exposures depends on the camera or film back.'
                          : undefined
                      }
                    >
                      {format === '135' && (
                        <div
                          className="flex flex-wrap items-center gap-2"
                          role="group"
                          aria-label="Common capacities"
                        >
                          <span className="text-sm text-muted-foreground">
                            Fill with:
                          </span>
                          {[12, 24, 27, 36].map((capacity) => (
                            <Button
                              key={capacity}
                              type="button"
                              variant={
                                exposureCapacity === String(capacity)
                                  ? 'secondary'
                                  : 'outline'
                              }
                              aria-pressed={
                                exposureCapacity === String(capacity)
                              }
                              onClick={() =>
                                form.setValue(
                                  'exposureCapacity',
                                  String(capacity),
                                  {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  }
                                )
                              }
                            >
                              {capacity}
                            </Button>
                          ))}
                        </div>
                      )}
                    </InputField>
                    {!existing && status !== 'loaded' && (
                      <InputField
                        control={form.control}
                        name="quantity"
                        label="Quantity"
                        type="number"
                        min="1"
                        max="100"
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <SelectField
                      control={form.control}
                      name="process"
                      label="Development process"
                      placeholder="Not recorded"
                      options={[
                        { value: null, label: 'Not recorded' },
                        ...FILM_PROCESSES.map((value) => ({
                          value,
                          label: value,
                        })),
                      ]}
                    />
                    <InputField
                      control={form.control}
                      name="shootingIso"
                      onChange={markIsoEdited}
                      label="Shooting ISO"
                      placeholder="e.g. 400"
                      type="number"
                      min="1"
                      max="25600"
                    />
                  </div>
                  <RichTextField
                    control={form.control}
                    name="notes"
                    label="Notes"
                    placeholder="e.g. Gift from a friend"
                    description="Record any notes about this roll."
                    maxLength={2000}
                  />
                  {selected?.formats.length === 0 && (
                    <p>Choose a format in this stock's family.</p>
                  )}
                </FieldGroup>
              </CardContent>
            </Card>
            <Card className="pt-0">
              <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
                How you got it
              </h2>
              <CardContent>
                <FieldGroup>
                  <FieldDescription>All optional</FieldDescription>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <DatePickerField
                      control={form.control}
                      name="receivedDate"
                      label="Date received"
                      maxDate={today}
                    />
                    <InputField
                      control={form.control}
                      name="source"
                      label="Where you got it"
                      placeholder="e.g. Camera store or gift"
                    />
                  </div>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <InputField
                      control={form.control}
                      name="amount"
                      label="Price per roll"
                      placeholder="e.g. 12.50"
                    />
                    <CurrencyField
                      control={form.control}
                      name="currency"
                      placeholder="e.g. USD or US Dollar"
                      value={form.watch('currency')}
                    />
                  </div>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <InputField
                      control={form.control}
                      name="expiryYear"
                      label="Expiry year"
                      placeholder="e.g. 2028"
                      type="number"
                    />
                    <SelectField
                      control={form.control}
                      name="expiryMonth"
                      label="Expiry month"
                      placeholder="Not recorded"
                      options={[
                        { value: null, label: 'Not recorded' },
                        ...Array.from({ length: 12 }, (_, index) => ({
                          value: String(index + 1),
                          label: monthName(index + 1),
                        })),
                      ]}
                    />
                  </div>
                </FieldGroup>
              </CardContent>
            </Card>
            {(existing?.loading || sectionsFor(status).shooting) && (
              <ShootingFields
                form={form}
                roll={existing}
                cameraOptions={cameraOptions(cameras, rolls, format, {
                  closed: status !== 'loaded',
                  rollId: existing?.id,
                })}
              />
            )}
            {(existing || sectionsFor(status).processing) && (
              <ProcessingFields
                form={form}
                roll={existing}
                saveDraft={saveLabDraft}
                LabField={LabField}
              />
            )}
            {(existing || sectionsFor(status).scan) && (
              <Scans form={form} roll={existing} saveDraft={saveScanDraft} />
            )}
          </fieldset>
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
        </div>
      </form>
    </>
  );
}
