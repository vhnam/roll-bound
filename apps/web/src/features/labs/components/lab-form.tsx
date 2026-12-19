'use client';

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useWatch } from 'react-hook-form';

import {
  COUNTRY_CODES,
  FILM_PROCESSES,
  type Lab,
  LAB_OPERATING_STATUSES,
  LAB_SERVICE_ANSWERS,
  STILL_FILM_FORMATS,
} from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';

import { useLabScanners } from '#/features/labs/components/lab-scanner-context';
import { LabScannerList } from '#/features/labs/components/lab-scanner-list';
import { countryName } from '#/features/labs/constants/labs.constants';
import type { useAddLabForm } from '#/features/labs/hooks/use-add-lab-form';
import {
  useLabText,
  useLabWorkspace,
} from '#/features/labs/hooks/use-lab-workspace';
import type { LabFormValues } from '#/features/labs/schema/lab-form.schema';

import { SignInLink } from '#/shared/components/auth/sign-in-link';
import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';
import { FieldNotesContext } from '#/shared/components/form/field-note';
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
import { TextareaField } from '#/shared/components/form/textarea-field';
import type { EditSave } from '#/shared/hooks/use-edit-save';
import { useLabels } from '#/shared/hooks/use-labels';
import {
  saveReturnDraft,
  takeReturnDraft,
} from '#/shared/lib/form/return-draft';
import { useAccountId } from '#/shared/providers/account-provider';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="pt-0">
      <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
        {title}
      </h2>
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </Card>
  );
}

/** The Add lab and Edit lab screens use the same full-screen form. */
export function LabForm({
  heading,
  headerActions,
  submitLabel,
  controller,
  cancelHref,
  labScanners = [],
}: {
  heading: string;
  /** The saved lab's scanners, which include archived public ones. */
  labScanners?: Lab['scanners'];
  headerActions?: ReactNode;
  submitLabel: string;
  /** Where Cancel leads; the list by default. */
  cancelHref?: string;
  controller: ReturnType<typeof useAddLabForm> & {
    edit?: EditSave;
    isSaveBlocked?: boolean;
    isSending?: boolean;
  };
}) {
  const { form, message, hasUnsavedChanges, isSaving, onSubmit, onChange } =
    controller;
  const { control } = form;
  const translate = useTranslations('labs');
  const locale = useLocale();
  const labels = useLabels();
  const text = useLabText();
  const workspace = useLabWorkspace();
  const countryOptions = [
    { value: '', label: translate('notRecorded'), pinned: true },
    ...COUNTRY_CODES.map((code) => ({
      value: code,
      label: countryName(code, locale),
    })).sort((left, right) => left.label.localeCompare(right.label, locale)),
  ];
  const answerLabels = {
    yes: translate('answerYes'),
    no: translate('answerNo'),
    unknown: translate('answerUnknown'),
  };
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const accountId = useAccountId();
  useEffect(() => {
    if (!searchParams.has('resumeRoll')) return;
    try {
      const draft = takeReturnDraft<{ values: LabFormValues; query: string }>(
        accountId,
        pathname
      );
      if (!draft) return;
      const { values, query } = draft;
      const scannerId = searchParams.get('scannerId');
      form.reset(
        {
          ...values,
          scannerIds: scannerId
            ? [...new Set([...values.scannerIds, scannerId])]
            : values.scannerIds,
        },
        { keepDefaultValues: true }
      );
      window.history.replaceState(
        null,
        '',
        query ? `${pathname}?${query}` : pathname
      );
    } catch {
      /* Ignore an invalid draft. */
    }
  }, [accountId, form, pathname, searchParams]);
  const scannerIds = useWatch({ control, name: 'scannerIds' });
  const defaultScannerId = useWatch({ control, name: 'defaultScannerId' });
  const { Choice: ScannerChoiceField, scanners } = useLabScanners();
  const scannerOf = (id: string) =>
    scanners.find((item) => item.id === id) ??
    labScanners.find((item) => item.id === id);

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
          {text.visibilityNote && (
            <p className="text-sm text-muted-foreground">
              {text.visibilityNote}
            </p>
          )}
          <Section title={translate('sectionLab')}>
            <InputField
              control={control}
              name="name"
              label={translate('name')}
              placeholder={translate('namePlaceholder')}
              aria-required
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
              name="address"
              label={translate('address')}
              placeholder={translate('addressPlaceholder')}
            />
            <div className="grid grid-cols-2 gap-4">
              <InputField
                control={control}
                name="city"
                label={translate('city')}
                placeholder={translate('cityPlaceholder')}
              />
              <SearchSelectField
                control={control}
                name="country"
                label={translate('country')}
                options={countryOptions}
                placeholder={translate('searchCountries')}
                onValueChange={onChange}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <InputField
                control={control}
                name="website"
                label={translate('website')}
                placeholder="https://"
                type="url"
              />
              <InputField
                control={control}
                name="email"
                label={translate('email')}
                placeholder={translate('emailPlaceholder')}
                type="email"
              />
              <InputField
                control={control}
                name="phone"
                label={translate('phone')}
                placeholder={translate('phonePlaceholder')}
                type="tel"
              />
            </div>
            <TextareaField
              control={control}
              name="socialLinks"
              label={translate('socialLinks')}
              placeholder={translate('socialLinksPlaceholder')}
              description={translate('socialLinksHelp')}
            />
            <SelectField
              control={control}
              name="operatingStatus"
              label={translate('operatingStatus')}
              options={LAB_OPERATING_STATUSES.map((value) => ({
                value,
                label: translate(`operating.${value}`),
              }))}
              onValueChange={onChange}
            />
          </Section>
          <Section title={translate('sectionScanners')}>
            <ScannerChoiceField
              publicOnly={workspace.rules.scope === 'public'}
              control={control}
              name="scannerChoice"
              label={translate('addScannerModel')}
              onAddScanner={() => {
                saveReturnDraft(accountId, pathname, {
                  values: form.getValues(),
                  query: searchParams.toString(),
                });
              }}
              onValueChange={() => {
                const id = form.getValues('scannerChoice');
                if (id && !scannerIds.includes(id))
                  form.setValue('scannerIds', [...scannerIds, id], {
                    shouldDirty: true,
                  });
                form.setValue('scannerChoice', '');
                onChange();
              }}
            />
            <LabScannerList
              rows={scannerIds.map((id) => ({ id, scanner: scannerOf(id) }))}
              defaultScannerId={defaultScannerId}
              onRemove={(id) => {
                form.setValue(
                  'scannerIds',
                  scannerIds.filter((value) => value !== id),
                  { shouldDirty: true }
                );
                if (defaultScannerId === id)
                  form.setValue('defaultScannerId', '', { shouldDirty: true });
                onChange();
              }}
            />
            {scannerIds.length > 0 && (
              <SelectField
                control={control}
                name="defaultScannerId"
                label={translate('defaultScanner')}
                options={[
                  { value: '', label: translate('none') },
                  ...scannerIds.map((id) => ({
                    value: id,
                    label: scannerOf(id)?.name ?? id,
                    disabled:
                      scannerOf(id)?.status === 'archived' &&
                      id !== defaultScannerId,
                  })),
                ]}
                onValueChange={onChange}
              />
            )}
          </Section>
          <Section title={translate('sectionServices')}>
            <CheckboxGroupField
              control={control}
              name="filmFormats"
              label={translate('filmFormats')}
              description={translate('filmFormatsHelp')}
              options={STILL_FILM_FORMATS.map((value) => ({
                value,
                label: labels.stillFormat(value),
              }))}
            />
            <CheckboxGroupField
              control={control}
              name="developmentProcesses"
              label={translate('development')}
              description={translate('developmentHelp')}
              options={FILM_PROCESSES.map((value) => ({
                value,
                label: labels.process(value),
              }))}
            />
            <div className="grid grid-cols-2 gap-4">
              <SelectField
                control={control}
                name="pushPull"
                label={translate('pushPull')}
                options={selectOptions(LAB_SERVICE_ANSWERS, answerLabels)}
                onValueChange={onChange}
              />
              <SelectField
                control={control}
                name="scanning"
                label={translate('scanning')}
                options={selectOptions(LAB_SERVICE_ANSWERS, answerLabels)}
                onValueChange={onChange}
              />
            </div>
            <InputField
              control={control}
              name="additionalServices"
              label={translate('additionalServices')}
              placeholder={translate('additionalServicesPlaceholder')}
            />
            <TextareaField
              control={control}
              name="serviceNotes"
              label={translate('serviceNotes')}
              placeholder={translate('serviceNotesPlaceholder')}
              maxLength={1000}
            />
          </Section>
        </div>
        <LeaveGuard
          when={hasUnsavedChanges}
          isUnconfirmed={controller.isUnconfirmed}
        />
      </form>
    </FieldNotesContext>
  );
}
