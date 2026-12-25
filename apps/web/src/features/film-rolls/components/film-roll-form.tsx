'use client';

import { useFormatter, useTranslations } from 'next-intl';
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
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { FilmRollDelete } from '#/features/film-rolls/components/film-roll-delete';
import {
  ProcessingFields,
  ShootingFields,
} from '#/features/film-rolls/components/film-roll-history-fields';
import type { useEditRollForm } from '#/features/film-rolls/hooks/use-edit-roll-form';
import type { useRollForm } from '#/features/film-rolls/hooks/use-film-rolls';
import {
  type RollFormSlots,
  sectionsFor,
} from '#/features/film-rolls/hooks/use-roll-fields';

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
import { useLabels } from '#/shared/hooks/use-labels';
import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';

/** What only adding rolls can need. */
type AddOnly = 'idConflict' | 'resetIds' | 'recoveryIds' | 'startNewBatch';
/** What useRollForm and useEditRollForm both return. */
export type RollFormController = Omit<ReturnType<typeof useRollForm>, AddOnly> &
  Partial<Pick<ReturnType<typeof useRollForm>, AddOnly>> & {
    edit?: ReturnType<typeof useEditRollForm>['edit'];
  };

export function FilmRollForm({
  existing,
  controller,
  Scans,
  LabField,
}: {
  existing?: FilmRoll;
  controller: RollFormController;
} & RollFormSlots) {
  const {
    form,
    addFilmStock,
    saveScanDraft,
    saveLabDraft,
    cameraChoices,
    newCamera,
    addCamera,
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
    recoveryIds = [],
    startNewBatch,
  } = controller;
  const translate = useTranslations('filmRolls.form');
  const labels = useLabels();
  const statusLabels = useRollStatusLabels();
  const formatter = useFormatter();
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
            {existing ? translate('editTitle') : translate('addTitle')}
          </h1>
          <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-3">
            {existing && <FilmRollDelete roll={existing} leaveAfter />}
            <Link
              href={existing ? `/film/rolls/${existing.id}` : '/film/rolls'}
              className={buttonVariants({ variant: 'outline' })}
            >
              {translate('cancel')}
            </Link>
            <SubmitButton
              label={
                unconfirmed && !existing
                  ? translate('checkSave')
                  : existing
                    ? translate('saveChanges')
                    : translate('addTitle')
              }
              isSaving={saving}
              disabled={stocks.isPending || idConflict || edit?.isBlocked}
            />
          </div>
        </div>
        <div className="space-y-6 p-8 [&_button]:scroll-mt-28 [&_input]:scroll-mt-28 [&_textarea]:scroll-mt-28 **:[[contenteditable=true]]:scroll-mt-28">
          {edit && <SaveConflictNotice edit={edit} />}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <fieldset
            disabled={(!existing && unconfirmed) || saving || edit?.isBlocked}
            className="space-y-6"
          >
            <Card className="pt-0">
              <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
                {translate('identification')}
              </h2>
              <CardContent>
                <FieldGroup>
                  <SelectField
                    control={form.control}
                    name="status"
                    label={
                      existing
                        ? translate('statusCorrection')
                        : translate('status')
                    }
                    description={
                      existing ? translate('statusCorrectionHelp') : undefined
                    }
                    options={selectOptions(FILM_ROLL_STATUSES, statusLabels)}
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
                      label={translate('filmStock')}
                      placeholder={translate('searchStocks')}
                      noMatchText={translate('noMatchingStocks')}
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
                              stock.scope === 'personal' && translate('mine'),
                              stock.status === 'archived' &&
                                translate('archived'),
                            ]
                              .filter(Boolean)
                              .join(', ')
                              .replace(/^(.+)$/, ' ($1)')}`,
                          })),
                        {
                          value: 'add-new-film-stock',
                          label: translate('addStock'),
                          content: (
                            <span className="flex w-full items-center justify-center border border-input px-3 py-2 font-medium text-popover-foreground group-data-highlighted/action:bg-accent group-data-highlighted/action:text-accent-foreground">
                              {translate('addStock')}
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
                      label={translate('format')}
                      disabled={!selected}
                      description={
                        !selected ? translate('selectStockFirst') : undefined
                      }
                      placeholder={
                        selected
                          ? translate('chooseFormat')
                          : translate('chooseStockFirst')
                      }
                      options={[
                        ...formats.map((format) => ({
                          value: format,
                          // The one format whose full name adds something.
                          label:
                            format === '135'
                              ? labels.stillFormat('135')
                              : labels.rollFormat(format),
                        })),
                        ...(existing &&
                        selected?.id === existing.filmStockId &&
                        !(formats as readonly string[]).includes(
                          existing.format
                        )
                          ? [
                              {
                                value: existing.format,
                                label: labels.rollFormat(existing.format),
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
                      label={translate('exposureCapacity')}
                      placeholder={
                        format === '135'
                          ? translate('capacityPlaceholder135')
                          : translate('capacityPlaceholderOther')
                      }
                      type="number"
                      min="1"
                      max="999"
                      description={
                        format === '120'
                          ? translate('capacity120Help')
                          : undefined
                      }
                    >
                      {format === '135' && (
                        <div
                          className="flex flex-wrap items-center gap-2"
                          role="group"
                          aria-label={translate('commonCapacities')}
                        >
                          <span className="text-sm text-muted-foreground">
                            {translate('fillWith')}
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
                        label={translate('quantity')}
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
                      label={translate('process')}
                      placeholder={translate('notRecorded')}
                      options={[
                        { value: null, label: translate('notRecorded') },
                        ...FILM_PROCESSES.map((value) => ({
                          value,
                          label: labels.process(value),
                        })),
                      ]}
                    />
                    <InputField
                      control={form.control}
                      name="shootingIso"
                      onChange={markIsoEdited}
                      label={translate('shootingIso')}
                      placeholder={translate('isoPlaceholder')}
                      type="number"
                      min="1"
                      max="25600"
                    />
                  </div>
                  <RichTextField
                    control={form.control}
                    name="notes"
                    label={translate('notes')}
                    placeholder={translate('notesPlaceholder')}
                    description={translate('notesHelp')}
                    maxLength={2000}
                  />
                  {selected?.formats.length === 0 && (
                    <p>{translate('chooseFamilyFormat')}</p>
                  )}
                </FieldGroup>
              </CardContent>
            </Card>
            <Card className="pt-0">
              <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
                {translate('howYouGotIt')}
              </h2>
              <CardContent>
                <FieldGroup>
                  <FieldDescription>
                    {translate('allOptional')}
                  </FieldDescription>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <DatePickerField
                      control={form.control}
                      name="receivedDate"
                      label={translate('dateReceived')}
                      maxDate={today}
                    />
                    <InputField
                      control={form.control}
                      name="source"
                      label={translate('source')}
                      placeholder={translate('sourcePlaceholder')}
                    />
                  </div>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <InputField
                      control={form.control}
                      name="amount"
                      label={translate('price')}
                      placeholder={translate('pricePlaceholder')}
                    />
                    <CurrencyField
                      control={form.control}
                      name="currency"
                      placeholder={translate('currencyPlaceholder')}
                      value={form.watch('currency')}
                    />
                  </div>
                  <div className="grid grid-cols-2 items-start gap-4">
                    <InputField
                      control={form.control}
                      name="expiryYear"
                      label={translate('expiryYear')}
                      placeholder={translate('expiryYearPlaceholder')}
                      type="number"
                    />
                    <SelectField
                      control={form.control}
                      name="expiryMonth"
                      label={translate('expiryMonth')}
                      placeholder={translate('notRecorded')}
                      options={[
                        { value: null, label: translate('notRecorded') },
                        ...Array.from({ length: 12 }, (_, index) => ({
                          value: String(index + 1),
                          label: formatter.dateTime(new Date(2000, index, 1), {
                            month: 'long',
                          }),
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
                cameraOptions={cameraChoices}
                newCamera={newCamera}
                onAddCamera={addCamera}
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
              {translate('generateIds')}
            </Button>
          )}
          {recoveryIds.length > 0 && (
            <div>
              <p>{translate('checkRolls')}</p>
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
                {translate('newBatch')}
              </Button>
            </div>
          )}
        </div>
      </form>
    </>
  );
}
