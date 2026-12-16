'use client';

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
import {
  OPERATING_STATUS_LABELS,
  countryName,
} from '#/features/labs/constants/labs.constants';
import type { useAddLabForm } from '#/features/labs/hooks/use-add-lab-form';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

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
import { STILL_FILM_FORMAT_LABELS } from '#/shared/constants/film-format-labels';
import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';
import type { EditSave } from '#/shared/hooks/use-edit-save';

const COUNTRY_OPTIONS = [
  { value: '', label: 'Not recorded', pinned: true },
  ...COUNTRY_CODES.map((code) => ({
    value: code,
    label: countryName(code),
  })).sort((left, right) => left.label.localeCompare(right.label)),
];

const ANSWER_LABELS = { yes: 'Yes', no: 'No', unknown: 'Unknown' };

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
  const workspace = useLabWorkspace();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  useEffect(() => {
    if (!searchParams.has('resumeRoll')) return;
    const key = `lab-draft:${pathname}`;
    const saved = sessionStorage.getItem(key);
    if (!saved) return;
    sessionStorage.removeItem(key);
    try {
      const { values, query } = JSON.parse(saved);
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
  }, [form, pathname, searchParams]);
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
          <Section title="Lab">
            <InputField
              control={control}
              name="name"
              label="Name"
              placeholder="e.g. Riverside Film Lab, Valencia"
              aria-required
            />
            <RichTextField
              control={control}
              name="description"
              label="Description (optional)"
              placeholder="e.g. Family-run lab with a drop-off counter."
              description="Shown on the lab's details screen."
              maxLength={2000}
              onValueChange={onChange}
            />
            <InputField
              control={control}
              name="address"
              label="Address (optional)"
              placeholder="e.g. 12 Station Road, 46003"
            />
            <div className="grid grid-cols-2 gap-4">
              <InputField
                control={control}
                name="city"
                label="City or area (optional)"
                placeholder="e.g. Valencia"
              />
              <SearchSelectField
                control={control}
                name="country"
                label="Country (optional)"
                options={COUNTRY_OPTIONS}
                placeholder="Search countries"
                onValueChange={onChange}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <InputField
                control={control}
                name="website"
                label="Website (optional)"
                placeholder="https://"
                type="url"
              />
              <InputField
                control={control}
                name="email"
                label="Email (optional)"
                placeholder="e.g. hello@example.com"
                type="email"
              />
              <InputField
                control={control}
                name="phone"
                label="Phone (optional)"
                placeholder="e.g. +34 960 000 000"
                type="tel"
              />
            </div>
            <TextareaField
              control={control}
              name="socialLinks"
              label="Social links (optional)"
              placeholder="e.g. https://instagram.com/yourlab"
              description="Up to 5 HTTPS addresses, one per line."
            />
            <SelectField
              control={control}
              name="operatingStatus"
              label="Operating status"
              options={selectOptions(
                LAB_OPERATING_STATUSES,
                OPERATING_STATUS_LABELS
              )}
              onValueChange={onChange}
            />
          </Section>
          <Section title="Scanners">
            <ScannerChoiceField
              publicOnly={workspace.rules.scope === 'public'}
              control={control}
              name="scannerChoice"
              label="Add scanner model"
              onAddScanner={() => {
                sessionStorage.setItem(
                  `lab-draft:${pathname}`,
                  JSON.stringify({
                    values: form.getValues(),
                    query: searchParams.toString(),
                  })
                );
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
                label="Default scanner"
                options={[
                  { value: '', label: 'None' },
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
          <Section title="Services">
            <CheckboxGroupField
              control={control}
              name="filmFormats"
              label="Film formats (optional)"
              description="Check the formats you know it takes. Leave all unchecked if not known."
              options={STILL_FILM_FORMATS.map((value) => ({
                value,
                label: STILL_FILM_FORMAT_LABELS[value],
              }))}
            />
            <CheckboxGroupField
              control={control}
              name="developmentProcesses"
              label="Development (optional)"
              description="Check the processes you know it develops. Leave all unchecked if not known."
              options={FILM_PROCESSES.map((value) => ({
                value,
                label: FILM_PROCESS_LABELS[value],
              }))}
            />
            <div className="grid grid-cols-2 gap-4">
              <SelectField
                control={control}
                name="pushPull"
                label="Push/pull"
                options={selectOptions(LAB_SERVICE_ANSWERS, ANSWER_LABELS)}
                onValueChange={onChange}
              />
              <SelectField
                control={control}
                name="scanning"
                label="Scanning"
                options={selectOptions(LAB_SERVICE_ANSWERS, ANSWER_LABELS)}
                onValueChange={onChange}
              />
            </div>
            <InputField
              control={control}
              name="additionalServices"
              label="Additional services (optional)"
              placeholder="e.g. Prints, slide mounting"
            />
            <TextareaField
              control={control}
              name="serviceNotes"
              label="Service notes (optional)"
              placeholder="e.g. C-41 runs on weekdays only."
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
