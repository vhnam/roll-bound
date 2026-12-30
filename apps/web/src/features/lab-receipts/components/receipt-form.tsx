'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ComponentType, ReactNode } from 'react';
import { type Control, useWatch } from 'react-hook-form';

import { Badge } from '@roll-bound/ui/components/badge';
import { buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { ReceiptLines } from '#/features/lab-receipts/components/receipt-lines';
import { ReceiptRollChoice } from '#/features/lab-receipts/components/receipt-roll-choice';
import type { useAddReceiptForm } from '#/features/lab-receipts/hooks/use-add-receipt-form';
import { LAB_RECEIPTS_PATH } from '#/features/lab-receipts/queries/lab-receipts.apis';
import type { ReceiptFormValues } from '#/features/lab-receipts/schema/receipt-form.schema';

import { SignInLink } from '#/shared/components/auth/sign-in-link';
import { CurrencyField } from '#/shared/components/form/currency-field';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { FieldNotesContext } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { SaveConflictNotice } from '#/shared/components/form/save-conflict';
import { SubmitButton } from '#/shared/components/form/submit-button';
import type { EditSave } from '#/shared/hooks/use-edit-save';

/** The lab choice belongs to the labs feature: the route passes it in. */
export type ReceiptLabField = ComponentType<{
  control: Control<ReceiptFormValues>;
  currentLabId?: string | null;
  onValueChange: () => void;
}>;

/** The Add receipt and Edit receipt screens use the same full-screen form. */
export function ReceiptForm({
  heading,
  submitLabel,
  controller,
  LabField,
  currentLabId,
  headerActions,
  children,
}: {
  heading: string;
  submitLabel: string;
  LabField: ReceiptLabField;
  currentLabId?: string | null;
  /** In the header, beside Cancel and Save. */
  headerActions?: ReactNode;
  /** Below the form. */
  children?: ReactNode;
  controller: ReturnType<typeof useAddReceiptForm> & {
    edit?: EditSave;
    isSaveBlocked?: boolean;
    isSending?: boolean;
  };
}) {
  const translate = useTranslations('labReceipts');
  const { form, message, hasUnsavedChanges, isSaving, onSubmit, onChange } =
    controller;
  const { control } = form;
  const currency = useWatch({ control, name: 'currency' });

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
              href={LAB_RECEIPTS_PATH}
              className={buttonVariants({ variant: 'outline' })}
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
          <Card>
            <CardContent>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="amount"
                    label={translate('total')}
                    inputMode="decimal"
                    aria-required
                  />
                  <CurrencyField
                    control={control}
                    name="currency"
                    value={currency}
                    onValueChange={onChange}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <DatePickerField
                    control={control}
                    name="date"
                    label={translate('date')}
                    maxDate={todayIsoDate()}
                    onValueChange={onChange}
                  />
                  <LabField
                    control={control}
                    currentLabId={currentLabId}
                    onValueChange={onChange}
                  />
                </div>
                <InputField
                  control={control}
                  name="orderCode"
                  label={translate('orderCode')}
                />
                <ReceiptRollChoice
                  form={form}
                  rolls={controller.rolls}
                  onValueChange={onChange}
                />
                <ReceiptLines
                  form={form}
                  rolls={controller.rolls}
                  onValueChange={onChange}
                />
              </FieldGroup>
            </CardContent>
          </Card>
          {children}
        </div>
        <LeaveGuard
          when={hasUnsavedChanges}
          isUnconfirmed={controller.isUnconfirmed}
        />
      </form>
    </FieldNotesContext>
  );
}
