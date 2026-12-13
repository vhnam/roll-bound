'use client';

import Link from 'next/link';

import {
  COLOR_BALANCES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_SIZES,
  FILM_TYPES,
} from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';

import {
  COLOR_BALANCE_LABELS,
  FILM_PROCESS_LABELS,
  FILM_SIZE_LABELS,
  FILM_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  FILM_STOCKS_PATH,
} from '#/features/film-stocks/constants/film-stocks.constants';
import type { useAddFilmStockForm } from '#/features/film-stocks/hooks/use-add-film-stock-form';

import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SelectField } from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';

type FilmStockFormController = ReturnType<typeof useAddFilmStockForm>;

type FilmStockFormProps = {
  heading: string;
  submitLabel: string;
  controller: FilmStockFormController;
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
  submitLabel,
  controller,
}: FilmStockFormProps) {
  const { form, message, hasUnsavedChanges, isSaving, onSubmit, onChange } =
    controller;
  const { control } = form;

  return (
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
          <Link
            href={FILM_STOCKS_PATH}
            className={buttonVariants({ variant: 'outline' })}
          >
            Cancel
          </Link>
          <SubmitButton label={submitLabel} isSaving={isSaving} />
        </div>
      </div>

      <div className="flex flex-col gap-6 p-8">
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
              <InputField
                control={control}
                name="boxIso"
                label="Box ISO (optional)"
                placeholder="200 or 100-400"
                description="Enter one value or a range as printed on the box."
              />
              <CheckboxGroupField
                control={control}
                name="formats"
                label="Formats (optional)"
                options={FILM_SIZES.map((value) => ({
                  value,
                  label: FILM_SIZE_LABELS[value],
                }))}
              />
              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  control={control}
                  name="process"
                  label="Process (optional)"
                  options={options(
                    FILM_PROCESSES,
                    FILM_PROCESS_LABELS,
                    'Not set'
                  )}
                  onValueChange={onChange}
                />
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
              </div>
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
      <LeaveGuard when={hasUnsavedChanges} />
    </form>
  );
}
