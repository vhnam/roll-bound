'use client';

import { useQueryClient } from '@tanstack/react-query';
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
import { SCAN_METHOD_LABELS } from '#/shared/constants/scan-method-labels';
import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { apiRequest } from '#/shared/lib/api-client';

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
  const params = useSearchParams();
  const [editing, setEditing] = useState(() => params.has('addScan'));
  const [error, setError] = useState('');
  const scanId = useRef<string | null>(null);
  const restored = useRef(false);
  const client = useQueryClient();
  const pathname = usePathname();
  const draftKey = `film-roll-scan-draft:${pathname}`;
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
      const saved = sessionStorage.getItem(draftKey);
      if (!saved) return;
      const values = JSON.parse(saved) as typeof blank;
      form.reset({
        ...values,
        labId: params.get('labId') ?? values.labId,
        scannerId: params.get('scannerId') ?? values.scannerId,
      });
      sessionStorage.removeItem(draftKey);
      // Restoring browser storage is an external synchronization.
      // oxlint-disable-next-line react/set-state-in-effect
      setEditing(true);
    } catch {
      // oxlint-disable-next-line react/set-state-in-effect
      setError('Could not restore the scan draft.');
    }
  }, [draftKey, form, params]);
  function saveDraft() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(form.getValues()));
      return true;
    } catch {
      setError('Could not save the scan draft.');
      return false;
    }
  }
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      setEditing(false);
      form.reset(blank);
      scanId.current = null;
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
    } else if (result.outcome === 'refused') setError(result.error.message);
    else if (result.outcome === 'changed') {
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
      setError('This roll changed elsewhere. Review it before trying again.');
    } else
      setError(
        'The save could not be confirmed. Check it before trying again.'
      );
  }
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(async (values) => {
      setError('');
      if (values.provider === 'lab' && !values.labId) {
        setError('Choose a lab.');
        return;
      }
      if (!!values.amount !== !!values.currency) {
        setError('Enter both cost and currency, or leave both empty.');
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
        Add scan
      </Button>
    );
  return (
    <form
      onSubmit={submit}
      className="w-full max-w-xl space-y-3 rounded-md border p-4"
    >
      <h2 className="font-heading text-lg">Add scan</h2>
      {roll.status === 'sentToLab' && (
        <p>Adding a scan does not mark this roll developed.</p>
      )}
      <SelectField
        control={form.control}
        name="method"
        label="Method"
        options={SCAN_METHODS.map((value) => ({
          value,
          label: SCAN_METHOD_LABELS[value],
        }))}
      />
      <SelectField
        control={form.control}
        name="provider"
        label="Scanned by"
        options={[
          { value: 'unknown', label: 'Unknown' },
          { value: 'lab', label: 'Lab' },
          { value: 'self', label: 'Self' },
        ]}
      />
      {provider === 'lab' && (
        <LabChoiceField
          control={form.control}
          name="labId"
          label="Lab"
          onAddLab={saveDraft}
        />
      )}
      {method === 'scanner' ? (
        <ScannerChoiceField
          control={form.control}
          name="scannerId"
          label="Scanner model"
          atLabIds={provider === 'lab' ? lab?.scannerIds : undefined}
          defaultScannerId={
            provider === 'lab' ? lab?.defaultScannerId : undefined
          }
          onAddScanner={saveDraft}
        />
      ) : (
        !!scannerId && (
          <p>
            The selected scanner model stays in this draft but will not be saved
            with this method.
          </p>
        )
      )}
      <DatePickerField
        control={form.control}
        name="scanDate"
        label="Scan date"
        maxDate={todayIsoDate()}
      />
      <InputField control={form.control} name="amount" label="Cost" />
      <InputField control={form.control} name="currency" label="Currency" />
      <InputField control={form.control} name="notes" label="Notes" />
      {error && <p role="alert">{error}</p>}
      {action.uncertain && (
        <Button
          type="button"
          onClick={() => void action.check().then(conclude)}
        >
          Check save
        </Button>
      )}
      <SubmitButton
        label="Save scan"
        isSaving={action.pending}
        disabled={action.uncertain}
      />
      <Button type="button" variant="outline" onClick={() => setEditing(false)}>
        Cancel
      </Button>
    </form>
  );
}
