'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { Scanner } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';

import { ScannerArchiveDialog } from '#/features/scanners/components/scanner-archive-dialog';
import { useAddScannerForm } from '#/features/scanners/hooks/use-add-scanner-form';
import { useEditScannerForm } from '#/features/scanners/hooks/use-edit-scanner-form';
import {
  useScannerText,
  useScannerWorkspace,
  workspaceScannerQuery,
} from '#/features/scanners/hooks/use-scanner-workspace';

import { SignInLink } from '#/shared/components/auth/sign-in-link';
import { FieldNotesContext } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SaveConflictNotice } from '#/shared/components/form/save-conflict';
import { SubmitButton } from '#/shared/components/form/submit-button';
import type { EditSave } from '#/shared/hooks/use-edit-save';
import { returnUrl } from '#/shared/lib/form/return-draft';

function Form({
  controller,
  heading,
  scanner,
  cancelHref,
}: {
  controller: ReturnType<typeof useAddScannerForm> & {
    edit?: EditSave;
    isSaveBlocked?: boolean;
    isSending?: boolean;
    canChangeStatus?: boolean;
    canDiscardChanges?: boolean;
    discardChanges?: () => void;
    statusActions?: ReturnType<typeof useEditScannerForm>['statusActions'];
  };
  heading: string;
  scanner?: Scanner;
  cancelHref?: string;
}) {
  const { form, message, onChange, onSubmit } = controller;
  const translate = useTranslations('scanners');
  const text = useScannerText();
  const workspace = useScannerWorkspace();
  return (
    <FieldNotesContext value={controller.edit?.notes ?? {}}>
      {controller.statusActions && (
        <ScannerArchiveDialog actions={controller.statusActions} />
      )}
      <form onSubmit={onSubmit} onChange={onChange} noValidate>
        <div className="sticky top-12 z-10 flex items-center gap-3 border-b bg-background px-8 py-2">
          <h1 className="flex-1 font-heading text-2xl">{heading}</h1>
          {message && (
            <Badge
              role="status"
              variant={message.isError ? 'destructive' : 'outline'}
            >
              {message.text}
            </Badge>
          )}
          {controller.canDiscardChanges && (
            <Button
              type="button"
              variant="outline"
              onClick={controller.discardChanges}
            >
              {translate('discard')}
            </Button>
          )}
          {scanner && controller.statusActions && (
            <Button
              type="button"
              variant="outline"
              disabled={!controller.canChangeStatus}
              onClick={() => controller.statusActions?.changeStatus(scanner)}
            >
              {translate(scanner.status === 'active' ? 'archive' : 'restore')}
            </Button>
          )}
          <Link
            href={cancelHref ?? workspace.listPath}
            className={buttonVariants({ variant: 'outline' })}
          >
            {translate('cancel')}
          </Link>
          {message?.needsSignIn && <SignInLink />}
          <SubmitButton
            label={scanner ? translate('saveChanges') : text.addLabel}
            isSaving={controller.isSaving}
            disabled={controller.isSaveBlocked}
          />
        </div>
        <div className="flex flex-col gap-6 p-8" inert={controller.isSending}>
          {controller.edit && <SaveConflictNotice edit={controller.edit} />}
          {text.visibilityNote && <p>{text.visibilityNote}</p>}
          <InputField
            control={form.control}
            name="name"
            label={translate('name')}
            placeholder={translate('namePlaceholder')}
            aria-required
          />
          <RichTextField
            control={form.control}
            name="description"
            label={translate('description')}
            placeholder={translate('descriptionPlaceholder')}
            description={translate('descriptionHelp')}
            maxLength={2000}
            onValueChange={onChange}
          />
        </div>
        <LeaveGuard
          when={controller.hasUnsavedChanges}
          isUnconfirmed={controller.isUnconfirmed}
        />
      </form>
    </FieldNotesContext>
  );
}
export function AddScannerForm({ returnToRoll }: { returnToRoll?: string }) {
  const { addLabel } = useScannerText();
  return (
    <Form
      controller={useAddScannerForm(returnToRoll)}
      heading={addLabel}
      cancelHref={returnToRoll ? returnUrl(returnToRoll) : undefined}
    />
  );
}
function LoadedScanner({ scanner }: { scanner: Scanner }) {
  const translate = useTranslations('scanners');
  return (
    <Form
      controller={useEditScannerForm(scanner)}
      heading={translate('edit', { name: scanner.name })}
      scanner={scanner}
    />
  );
}
export function EditScannerForm({ id }: { id: string }) {
  const translate = useTranslations('scanners');
  const workspace = useScannerWorkspace();
  const query = useQuery({
    ...workspaceScannerQuery(workspace, id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (query.data && workspace.rules.canEdit(query.data))
    return <LoadedScanner scanner={query.data} />;
  if (query.isPending) return <p>{translate('loadingOne')}</p>;
  return (
    <div>
      <p>{translate('unavailable')}</p>
      <Link href={workspace.listPath}>{translate('back')}</Link>
      {query.isError && (
        <Button onClick={() => void query.refetch()}>
          {translate('retry')}
        </Button>
      )}
    </div>
  );
}
