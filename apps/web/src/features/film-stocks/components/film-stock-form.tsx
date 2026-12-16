'use client';

import { useQuery } from '@tanstack/react-query';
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

import {
  COLOR_BALANCE_LABELS,
  FILM_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
} from '#/features/film-stocks/constants/film-stocks.constants';
import type { useAddFilmStockForm } from '#/features/film-stocks/hooks/use-add-film-stock-form';
import {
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
import {
  MOTION_PICTURE_FILM_FORMAT_LABELS,
  STILL_FILM_FORMAT_LABELS,
} from '#/shared/constants/film-format-labels';
import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';
import type { EditSave } from '#/shared/hooks/use-edit-save';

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
  labels: Record<Value, string>,
  firstLabel: string
) => [
  { value: null, label: firstLabel },
  ...values.map((value) => ({ value, label: labels[value] })),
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
    { value: 'still', label: 'Still' },
    { value: 'motionPicture', label: 'Motion-picture' },
  ];
  const originalStockOptions = [
    { value: null, label: 'No linked original stock' },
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
              Cancel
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
          {workspace.visibilityNote && (
            <p className="text-sm text-muted-foreground">
              {workspace.visibilityNote}
            </p>
          )}
          <Card className="pt-0">
            <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
              Film stock
            </h2>
            <CardContent>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="brand"
                    label="Brand"
                    placeholder="e.g. Kodak"
                    aria-required
                  />
                  <InputField
                    control={control}
                    name="name"
                    label="Name"
                    placeholder="e.g. Gold 200"
                    aria-required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="manufacturer"
                    label="Manufacturer (optional)"
                    placeholder="e.g. Kodak Alaris"
                  />
                  <SelectField
                    control={control}
                    name="filmType"
                    label="Film type (optional)"
                    options={options(FILM_TYPES, FILM_TYPE_LABELS, 'Not set')}
                    onValueChange={onChange}
                  />
                </div>
                <SelectField
                  control={control}
                  name="originalStockId"
                  label="Original film stock (optional)"
                  options={originalStockOptions}
                  placeholder="Choose an original stock"
                  disabled={originalStocks.isPending}
                  onValueChange={onChange}
                />
                <InputField
                  control={control}
                  name="boxIso"
                  label="Box ISO (optional)"
                  placeholder="200, 100-400 or 320D"
                  description="Enter the printed value or range, including any suffix."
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
                  label="Format family"
                  options={formatFamilyOptions}
                  description="Choose one family. Changing it clears the other family's formats."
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
                    label="Still film formats (optional)"
                    description="Choose every still format this stock is available in."
                    options={STILL_FILM_FORMATS.map((value) => ({
                      value,
                      label: STILL_FILM_FORMAT_LABELS[value],
                    }))}
                  />
                ) : (
                  <CheckboxGroupField
                    control={control}
                    name="motionPictureFormats"
                    label="Motion-picture formats (optional)"
                    description="Choose every motion-picture format this stock is available in."
                    options={MOTION_PICTURE_FILM_FORMATS.map((value) => ({
                      value,
                      label: MOTION_PICTURE_FILM_FORMAT_LABELS[value],
                    }))}
                  />
                )}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-medium">Process recommendations</h3>
                      <p className="text-sm text-muted-foreground">
                        Defaults to Box ISO, or the midpoint of a range. Edit it
                        when needed.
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
                      Add process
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
                        label="Process"
                        options={options(
                          FILM_PROCESSES,
                          FILM_PROCESS_LABELS,
                          'Choose process'
                        )}
                        onValueChange={onChange}
                      />
                      <InputField
                        control={control}
                        name={`processRecommendations.${index}.recommendedShootingIso`}
                        label="Recommended shooting ISO (optional)"
                        type="number"
                        min={1}
                        max={25600}
                        step={1}
                        placeholder="200"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={`Remove process recommendation ${index + 1}`}
                        onClick={() => processRecommendations.remove(index)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
                <SelectField
                  control={control}
                  name="colorBalance"
                  label="Color balance"
                  options={options(
                    COLOR_BALANCES,
                    COLOR_BALANCE_LABELS,
                    'Choose color balance'
                  )}
                  onValueChange={onChange}
                />
                <SelectField
                  control={control}
                  name="productionStatus"
                  label="Production status"
                  options={options(
                    FILM_PRODUCTION_STATUSES,
                    PRODUCTION_STATUS_LABELS,
                    'Choose production status'
                  )}
                  onValueChange={onChange}
                />
                <RichTextField
                  control={control}
                  name="description"
                  label="Description (optional)"
                  placeholder="Film characteristics and notes."
                  description="Shown on the film stock details screen."
                  maxLength={2000}
                  onValueChange={onChange}
                />
                <InputField
                  control={control}
                  name="productWebsite"
                  label="Product website (optional)"
                  placeholder="https://example.com/film"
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
