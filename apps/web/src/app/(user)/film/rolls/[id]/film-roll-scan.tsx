'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useSearchParams } from 'next/navigation';
import { type BaseSyntheticEvent, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { type FilmRoll, SCAN_METHODS } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { LabChoiceField, useLabChoice } from '#/features/labs';
import { ScannerChoiceField } from '#/features/scanners';

import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';
import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useLabels } from '#/shared/hooks/use-labels';
import { apiRequest } from '#/shared/lib/api-client';
import {
  saveReturnDraft,
  takeReturnDraft,
} from '#/shared/lib/form/return-draft';
import { useAccountId } from '#/shared/providers/account-provider';

const blank = {
  method: 'unknown',
  provider: 'unknown',
  labId: '',
  scannerId: '',
  scanDate: '',
  amount: '',
  currency: '',
  notes: '',
};

export function FilmRollScan({ roll }: { roll: FilmRoll }) {
  const translate = useTranslations('filmRolls.scans');
  const errorMessage = useErrorMessage();
  const labels = useLabels();
  const validation = useTranslations('filmRolls.validation');
  const params = useSearchParams();
  const [editing, setEditing] = useState(() => params.has('addScan'));
  const [error, setError] = useState('');
  const scanId = useRef<string | null>(null);
  const restored = useRef(false);
  const client = useQueryClient();
  const pathname = usePathname();
  const accountId = useAccountId();
  const draftForm = `scan:${pathname}`;
  const form = useForm({ defaultValues: blank });
  const method = useWatch({ control: form.control, name: 'method' });
  const provider = useWatch({ control: form.control, name: 'provider' });
  const labId = useWatch({ control: form.control, name: 'labId' });
  const scannerId = useWatch({ control: form.control, name: 'scannerId' });
  const { lab } = useLabChoice(labId);
  const action = useConfirmedAction({
    version: roll.version,
    read: () => apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`),
  });
  useEffect(() => {
    if (!params.has('resumeRoll') || restored.current) return;
    restored.current = true;
    try {
      const values = takeReturnDraft<typeof blank>(accountId, draftForm);
      if (!values) return;
      form.reset({
        ...values,
        labId: params.get('labId') ?? values.labId,
        scannerId: params.get('scannerId') ?? values.scannerId,
      });
      // Restoring browser storage is an external synchronization.
      // oxlint-disable-next-line react/set-state-in-effect
      setEditing(true);
    } catch {
      // oxlint-disable-next-line react/set-state-in-effect
      setError(translate('restoreFailed'));
    }
  }, [accountId, draftForm, form, params, translate]);
  function saveDraft() {
    try {
      saveReturnDraft(accountId, draftForm, form.getValues());
      return true;
    } catch {
      setError(translate('saveDraftFailed'));
      return false;
    }
  }
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      setEditing(false);
      form.reset(blank);
      scanId.current = null;
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
    } else if (result.outcome === 'refused')
      setError(errorMessage(result.error));
    else if (result.outcome === 'changed') {
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
      setError(translate('changed'));
    } else setError(translate('unconfirmed'));
  }
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(async (values) => {
      setError('');
      if (values.provider === 'lab' && !values.labId) {
        setError(validation('labRequired'));
        return;
      }
      if (!!values.amount !== !!values.currency) {
        setError(validation('costBoth'));
        return;
      }
      const scan = {
        id: (scanId.current ??= crypto.randomUUID()),
        method: values.method,
        labId: values.provider === 'lab' ? values.labId : null,
        selfScanned: values.provider === 'self',
        scannerId:
          values.method === 'scanner' ? values.scannerId || null : null,
        scanDate: values.scanDate || null,
        cost: values.amount
          ? { amount: values.amount, currency: values.currency }
          : null,
        notes: values.notes || null,
      };
      await conclude(
        await action.run(
          () =>
            apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
              method: 'POST',
              body: { action: 'addScan', expectedVersion: roll.version, scan },
            }),
          (latest) => latest.scans.some((item) => item.id === scan.id)
        )
      );
    })(event);
  if (!['sentToLab', 'developed'].includes(roll.status)) return null;
  if (!editing)
    return (
      <Button variant="outline" onClick={() => setEditing(true)}>
        {translate('add')}
      </Button>
    );
  return (
    <form
      onSubmit={submit}
      className="w-full max-w-xl space-y-3 rounded-md border p-4"
    >
      <h2 className="font-heading text-lg">{translate('add')}</h2>
      {roll.status === 'sentToLab' && <p>{translate('notDeveloped')}</p>}
      <SelectField
        control={form.control}
        name="method"
        label={translate('method')}
        options={SCAN_METHODS.map((value) => ({
          value,
          label: labels.scanMethod(value),
        }))}
      />
      <SelectField
        control={form.control}
        name="provider"
        label={translate('scannedBy')}
        options={[
          { value: 'unknown', label: translate('providerUnknown') },
          { value: 'lab', label: translate('providerLab') },
          { value: 'self', label: translate('providerSelf') },
        ]}
      />
      {provider === 'lab' && (
        <LabChoiceField
          control={form.control}
          name="labId"
          label={translate('lab')}
          onAddLab={saveDraft}
        />
      )}
      {method === 'scanner' ? (
        <ScannerChoiceField
          control={form.control}
          name="scannerId"
          label={translate('scannerModel')}
          atLabIds={provider === 'lab' ? lab?.scannerIds : undefined}
          defaultScannerId={
            provider === 'lab' ? lab?.defaultScannerId : undefined
          }
          onAddScanner={saveDraft}
        />
      ) : (
        !!scannerId && <p>{translate('scannerKept')}</p>
      )}
      <DatePickerField
        control={form.control}
        name="scanDate"
        label={translate('scanDate')}
        maxDate={todayIsoDate()}
      />
      <InputField
        control={form.control}
        name="amount"
        label={translate('cost')}
      />
      <InputField
        control={form.control}
        name="currency"
        label={translate('currency')}
      />
      <InputField
        control={form.control}
        name="notes"
        label={translate('notes')}
      />
      {error && <p role="alert">{error}</p>}
      {action.uncertain && (
        <Button
          type="button"
          onClick={() => void action.check().then(conclude)}
        >
          {translate('checkSave')}
        </Button>
      )}
      <SubmitButton
        label={translate('save')}
        isSaving={action.pending}
        disabled={action.uncertain}
      />
      <Button type="button" variant="outline" onClick={() => setEditing(false)}>
        {translate('cancel')}
      </Button>
    </form>
  );
}
