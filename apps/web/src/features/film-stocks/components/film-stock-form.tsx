'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';

import {
  COLOR_BALANCES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_TYPES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';

import type { useAddFilmStockForm } from '#/features/film-stocks/hooks/use-add-film-stock-form';
import {
  useFilmStockText,
  useFilmStockWorkspace,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import type { FilmStock } from '#/features/film-stocks/queries';
import { getRecommendedIsoFromBoxIso } from '#/features/film-stocks/schema/film-stock-form.schema';

import { SignInLink } from '#/shared/components/auth/sign-in-link';
import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';
import { FieldNotesContext } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SaveConflictNotice } from '#/shared/components/form/save-conflict';
import { SelectField } from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';
import type { EditSave } from '#/shared/hooks/use-edit-save';
import { useLabels } from '#/shared/hooks/use-labels';

type FilmStockFormController = ReturnType<typeof useAddFilmStockForm>;

type FilmStockFormProps = {
  heading: string;
  headerActions?: ReactNode;
  submitLabel: string;
  controller: FilmStockFormController & {
    edit?: EditSave;
    isSaveBlocked?: boolean;
    isSending?: boolean;
    isUnconfirmed?: boolean;
  };
  cancelHref?: string;
  currentStockId?: string;
  currentOriginalStock?: FilmStock['originalStock'];
};

const options = <Value extends string>(
  values: readonly Value[],
  labelOf: (value: Value) => string,
  firstLabel: string
) => [
  { value: null, label: firstLabel },
  ...values.map((value) => ({ value, label: labelOf(value) })),
];

/** The Add film stock and Edit film stock screens use the same full-screen form. */
export function FilmStockForm({
  heading,
  headerActions,
  submitLabel,
  controller,
  currentStockId,
  cancelHref,
  currentOriginalStock,
}: FilmStockFormProps) {
  const { form, message, hasUnsavedChanges, isSaving, onSubmit, onChange } =
    controller;
  const { control, getFieldState, getValues, setValue } = form;
  const translate = useTranslations('filmStocks');
  const labels = useLabels();
  const text = useFilmStockText();
  const workspace = useFilmStockWorkspace();
  const originalStocks = useQuery(workspaceStocksQuery(workspace));
  const defaultProcess = useWatch({
    control,
    name: 'processRecommendations.0.process',
  });
  const formatFamily = useWatch({ control, name: 'formatFamily' });
  const defaultShootingIsoField =
    'processRecommendations.0.recommendedShootingIso' as const;
  const hasAutoRecommendedIso = useRef(!getValues(defaultShootingIsoField));
  const processRecommendations = useFieldArray({
    control,
    name: 'processRecommendations',
  });
  const formatFamilyOptions = [
    { value: 'still', label: translate('familyStill') },
    { value: 'motionPicture', label: translate('familyMotion') },
  ];
  const originalStockOptions = [
    { value: null, label: translate('noOriginal') },
    ...(originalStocks.data ?? [])
      .filter(
        (stock) =>
          stock.id !== currentStockId && workspace.rules.allowsOriginal(stock)
      )
      .map((stock) => ({
        value: stock.id,
        label: `${stock.brand} ${stock.name}`,
      })),
    ...(currentOriginalStock &&
    !originalStocks.data?.some((stock) => stock.id === currentOriginalStock.id)
      ? [
          {
            value: currentOriginalStock.id,
            label: `${currentOriginalStock.brand} ${currentOriginalStock.name}`,
          },
        ]
      : []),
  ];

  return (
    <FieldNotesContext value={controller.edit?.notes ?? {}}>
      <form
        className="flex flex-col"
        onSubmit={onSubmit}
        onChange={onChange}
        noValidate
      >
        <div className="sticky top-12 z-10 flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b bg-background px-8 py-1">
          <h1 className="min-w-0 flex-1 truncate font-heading text-2xl">
            {heading}
          </h1>
          <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-3">
            {message && (
              <Badge
                role="status"
                variant={message.isError ? 'destructive' : 'outline'}
                className="h-auto max-w-md wrap-break-word whitespace-normal"
              >
                {message.text}
              </Badge>
            )}
            {headerActions}
            <Link
              href={cancelHref ?? workspace.listPath}
              className={buttonVariants({
                variant:
                  workspace.rules.scope === 'public' && currentStockId
                    ? 'ghost'
                    : 'outline',
              })}
            >
              {translate('cancel')}
            </Link>
            {message?.needsSignIn && <SignInLink />}
            <SubmitButton
              label={submitLabel}
              isSaving={isSaving}
              disabled={controller.isSaveBlocked}
            />
          </div>
        </div>

        <div className="flex flex-col gap-6 p-8" inert={controller.isSending}>
          {controller.edit && <SaveConflictNotice edit={controller.edit} />}
          {text.visibilityNote && (
            <p className="text-sm text-muted-foreground">
              {text.visibilityNote}
            </p>
          )}
          <Card className="pt-0">
            <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
              {translate('card')}
            </h2>
            <CardContent>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="brand"
                    label={translate('brand')}
                    placeholder={translate('brandPlaceholder')}
                    aria-required
                  />
                  <InputField
                    control={control}
                    name="name"
                    label={translate('name')}
                    placeholder={translate('namePlaceholder')}
                    aria-required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="manufacturer"
                    label={translate('manufacturer')}
                    placeholder={translate('manufacturerPlaceholder')}
                  />
                  <SelectField
                    control={control}
                    name="filmType"
                    label={translate('filmType')}
                    options={options(
                      FILM_TYPES,
                      labels.filmType,
                      labels.notSet
                    )}
                    onValueChange={onChange}
                  />
                </div>
                <SelectField
                  control={control}
                  name="originalStockId"
                  label={translate('original')}
                  options={originalStockOptions}
                  placeholder={translate('originalPlaceholder')}
                  disabled={originalStocks.isPending}
                  onValueChange={onChange}
                />
                <InputField
                  control={control}
                  name="boxIso"
                  label={translate('boxIso')}
                  placeholder={translate('boxIsoPlaceholder')}
                  description={translate('boxIsoHelp')}
                  onBlur={(event) => {
                    if (
                      defaultProcess !== 'C-41' ||
                      getFieldState(defaultShootingIsoField).isTouched ||
                      (!hasAutoRecommendedIso.current &&
                        getValues(defaultShootingIsoField) !== '')
                    ) {
                      return;
                    }
                    const iso = getRecommendedIsoFromBoxIso(event.target.value);
                    setValue(
                      defaultShootingIsoField,
                      iso === null ? '' : String(iso),
                      { shouldValidate: true }
                    );
                    hasAutoRecommendedIso.current = true;
                  }}
                />
                <SelectField
                  control={control}
                  name="formatFamily"
                  label={translate('formatFamily')}
                  options={formatFamilyOptions}
                  description={translate('formatFamilyHelp')}
                  onValueChange={() => {
                    if (getValues('formatFamily') === 'still') {
                      setValue('motionPictureFormats', [], {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    } else {
                      setValue('formats', [], {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }
                    onChange();
                  }}
                />
                {formatFamily === 'still' ? (
                  <CheckboxGroupField
                    control={control}
                    name="formats"
                    label={translate('stillFormats')}
                    description={translate('stillFormatsHelp')}
                    options={STILL_FILM_FORMATS.map((value) => ({
                      value,
                      label: labels.stillFormat(value),
                    }))}
                  />
                ) : (
                  <CheckboxGroupField
                    control={control}
                    name="motionPictureFormats"
                    label={translate('motionFormats')}
                    description={translate('motionFormatsHelp')}
                    options={MOTION_PICTURE_FILM_FORMATS.map((value) => ({
                      value,
                      label: labels.motionFormat(value),
                    }))}
                  />
                )}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xs font-medium">
                        {translate('processes')}
                      </h3>
                      <p className="text-xs/normal text-muted-foreground">
                        {translate('processesHelp')}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        processRecommendations.append({
                          process: '',
                          recommendedShootingIso: '',
                        })
                      }
                    >
                      {translate('addProcess')}
                    </Button>
                  </div>
                  {processRecommendations.fields.map((field, index) => (
                    <div
                      key={field.key}
                      className="grid grid-cols-[1fr_1fr_auto] items-end gap-4"
                    >
                      <SelectField
                        control={control}
                        name={`processRecommendations.${index}.process`}
                        label={translate('process')}
                        options={options(
                          FILM_PROCESSES,
                          labels.process,
                          translate('chooseProcess')
                        )}
                        onValueChange={onChange}
                      />
                      <InputField
                        control={control}
                        name={`processRecommendations.${index}.recommendedShootingIso`}
                        label={translate('shootingIso')}
                        type="number"
                        min={1}
                        max={25600}
                        step={1}
                        placeholder="200"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={translate('removeProcess', {
                          number: index + 1,
                        })}
                        onClick={() => processRecommendations.remove(index)}
                      >
                        {translate('remove')}
                      </Button>
                    </div>
                  ))}
                </div>
                <SelectField
                  control={control}
                  name="colorBalance"
                  label={translate('colorBalance')}
                  options={options(
                    COLOR_BALANCES,
                    labels.colorBalance,
                    translate('chooseColorBalance')
                  )}
                  onValueChange={onChange}
                />
                <SelectField
                  control={control}
                  name="productionStatus"
                  label={translate('productionStatus')}
                  options={options(
                    FILM_PRODUCTION_STATUSES,
                    labels.productionStatus,
                    translate('chooseProductionStatus')
                  )}
                  onValueChange={onChange}
                />
                <RichTextField
                  control={control}
                  name="description"
                  label={translate('description')}
                  placeholder={translate('descriptionPlaceholder')}
                  description={translate('descriptionHelp')}
                  maxLength={2000}
                  onValueChange={onChange}
                />
                <InputField
                  control={control}
                  name="productWebsite"
                  label={translate('website')}
                  placeholder={translate('websitePlaceholder')}
                  type="url"
                />
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
        <LeaveGuard
          when={hasUnsavedChanges}
          isUnconfirmed={controller.isUnconfirmed}
        />
      </form>
    </FieldNotesContext>
  );
}
