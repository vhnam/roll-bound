'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import {
  FILM_PROCESSES,
  type FilmProcess,
  type FilmRoll,
} from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { LabChoiceField, LabServicesNote } from '#/features/labs';

import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';
import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';
import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { apiRequest } from '#/shared/lib/api-client';

export function FilmRollDevelopment({ roll }: { roll: FilmRoll }) {
  const [mode, setMode] = useState<'sendToLab' | 'markDeveloped' | null>(null);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const form = useForm({
    defaultValues: {
      provider: roll.selfDeveloped
        ? 'self'
        : roll.developmentLabId
          ? 'lab'
          : 'unknown',
      developmentLabId: roll.developmentLabId ?? '',
      submissionDate: roll.submissionDate ?? '',
      process: roll.process ?? '',
      pushPull: String(roll.pushPull),
      negativeCode: roll.negativeCode ?? '',
      processingNotes: roll.processingNotes ?? '',
      developedDate: roll.developedDate ?? '',
      amount: roll.processingCost?.amount ?? '',
      currency: roll.processingCost?.currency ?? '',
    },
  });
  const provider = useWatch({ control: form.control, name: 'provider' });
  const labId = useWatch({ control: form.control, name: 'developmentLabId' });
  const process = useWatch({ control: form.control, name: 'process' });
  const submissionDate = useWatch({
    control: form.control,
    name: 'submissionDate',
  });
  const negativeCode = useWatch({
    control: form.control,
    name: 'negativeCode',
  });
  // The form kept while Add lab is open.
  const params = useSearchParams();
  const draftKey = `film-roll-development-draft:${usePathname()}`;
  const restored = useRef(false);
  useEffect(() => {
    if (!params.has('resumeRoll') || restored.current) return;
    restored.current = true;
    try {
      const saved = sessionStorage.getItem(draftKey);
      if (!saved) return;
      sessionStorage.removeItem(draftKey);
      const draft = JSON.parse(saved);
      form.reset({
        ...draft.values,
        developmentLabId: params.get('labId') ?? draft.values.developmentLabId,
      });
      // Restoring browser storage is an external synchronization.
      // oxlint-disable-next-line react/set-state-in-effect
      setMode(draft.mode);
    } catch {
      // oxlint-disable-next-line react/set-state-in-effect
      setError('Could not restore the development draft.');
    }
  }, [draftKey, form, params]);
  function saveDraft() {
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({ mode, values: form.getValues() })
      );
      return true;
    } catch {
      setError('Could not save the development draft.');
      return false;
    }
  }
  const action = useConfirmedAction({
    version: roll.version,
    read: () => apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`),
  });
  if (!['exposed', 'sentToLab'].includes(roll.status)) return null;
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      setMode(null);
      await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    } else if (result.outcome === 'refused') setError(result.error.message);
    else if (result.outcome === 'changed') {
      setMode(null);
      await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
      setError('This roll changed elsewhere. Review it before trying again.');
    } else
      setError(
        'The save could not be confirmed. Check it before trying again.'
      );
  }
  const submit = form.handleSubmit(async (values) => {
    if (!mode) return;
    setError('');
    if (values.provider === 'lab' && !values.developmentLabId) {
      setError('Choose a lab.');
      return;
    }
    const body = {
      action: mode,
      expectedVersion: roll.version,
      developmentLabId:
        values.provider === 'lab' ? values.developmentLabId || null : null,
      selfDeveloped: values.provider === 'self',
      submissionDate: values.submissionDate || null,
      process: values.process || null,
      pushPull: Number(values.pushPull),
      negativeCode: values.negativeCode || null,
      processingNotes: values.processingNotes || null,
      developedDate: values.developedDate || null,
      processingCost:
        values.amount || values.currency
          ? { amount: values.amount, currency: values.currency }
          : null,
    };
    const result = await action.run(
      () =>
        apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
          method: 'POST',
          body,
        }),
      (latest) =>
        latest.status === (mode === 'sendToLab' ? 'sentToLab' : 'developed') &&
        latest.developmentLabId === body.developmentLabId &&
        latest.selfDeveloped === body.selfDeveloped &&
        latest.submissionDate === body.submissionDate &&
        latest.process === body.process &&
        latest.pushPull === body.pushPull &&
        latest.negativeCode === body.negativeCode &&
        latest.processingNotes === body.processingNotes &&
        latest.developedDate === body.developedDate &&
        JSON.stringify(latest.processingCost) ===
          JSON.stringify(body.processingCost)
    );
    await conclude(result);
  });
  if (!mode)
    return (
      <div className="flex gap-2">
        {roll.status === 'exposed' && (
          <Button variant="outline" onClick={() => setMode('sendToLab')}>
            Send to lab
          </Button>
        )}
        <Button variant="outline" onClick={() => setMode('markDeveloped')}>
          Mark developed
        </Button>
      </div>
    );
  return (
    <form
      onSubmit={submit}
      className="w-full max-w-xl space-y-3 rounded-md border p-4"
    >
      <h2 className="font-heading text-lg">
        {mode === 'sendToLab' ? 'Send to lab' : 'Mark developed'}
      </h2>
      <SelectField
        control={form.control}
        name="provider"
        label="Development by"
        options={[
          { value: 'unknown', label: 'Not recorded' },
          { value: 'lab', label: 'Lab' },
          { value: 'self', label: 'Self-developed' },
        ]}
      />
      {provider === 'lab' && (
        <LabChoiceField
          control={form.control}
          name="developmentLabId"
          label="Lab"
          currentLabId={roll.developmentLabId}
          onAddLab={saveDraft}
        />
      )}
      {(provider !== 'self' || !!submissionDate) && (
        <DatePickerField
          control={form.control}
          name="submissionDate"
          label="Submission date"
          maxDate={todayIsoDate()}
        />
      )}
      <SelectField
        control={form.control}
        name="process"
        label="Development process"
        options={[
          { value: null, label: 'Not recorded' },
          ...FILM_PROCESSES.map((value) => ({
            value,
            label: FILM_PROCESS_LABELS[value],
          })),
        ]}
      />
      {provider === 'lab' && (
        <LabServicesNote
          labId={labId}
          process={(process || null) as FilmProcess | null}
        />
      )}
      <InputField
        control={form.control}
        name="pushPull"
        label="Push/pull stops"
        type="number"
      />
      {(provider !== 'self' || !!negativeCode) && (
        <InputField
          control={form.control}
          name="negativeCode"
          label="Lab negative code"
        />
      )}
      <InputField
        control={form.control}
        name="processingNotes"
        label="Processing notes"
      />
      {mode === 'markDeveloped' && (
        <>
          <DatePickerField
            control={form.control}
            name="developedDate"
            label="Developed date"
            maxDate={todayIsoDate()}
          />
          <InputField
            control={form.control}
            name="amount"
            label="Processing cost"
          />
          <InputField control={form.control} name="currency" label="Currency" />
        </>
      )}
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
        label={mode === 'sendToLab' ? 'Save as sent' : 'Save as developed'}
        isSaving={action.pending}
        disabled={action.uncertain}
      />
      <Button type="button" variant="outline" onClick={() => setMode(null)}>
        Cancel
      </Button>
    </form>
  );
}
