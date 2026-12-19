'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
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

export function FilmRollDevelopment({ roll }: { roll: FilmRoll }) {
  const translate = useTranslations('filmRolls.development');
  const formText = useTranslations('filmRolls.form');
  const errorMessage = useErrorMessage();
  const labels = useLabels();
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
  const accountId = useAccountId();
  const draftForm = `development:${usePathname()}`;
  const restored = useRef(false);
  useEffect(() => {
    if (!params.has('resumeRoll') || restored.current) return;
    restored.current = true;
    try {
      const draft = takeReturnDraft<{
        values: Required<NonNullable<typeof form.formState.defaultValues>>;
        mode: typeof mode;
      }>(accountId, draftForm);
      if (!draft) return;
      form.reset({
        ...draft.values,
        developmentLabId: params.get('labId') ?? draft.values.developmentLabId,
      });
      // Restoring browser storage is an external synchronization.
      // oxlint-disable-next-line react/set-state-in-effect
      setMode(draft.mode);
    } catch {
      // oxlint-disable-next-line react/set-state-in-effect
      setError(translate('restoreFailed'));
    }
  }, [accountId, draftForm, form, params, translate]);
  function saveDraft() {
    try {
      saveReturnDraft(accountId, draftForm, {
        mode,
        values: form.getValues(),
      });
      return true;
    } catch {
      setError(translate('saveDraftFailed'));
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
    } else if (result.outcome === 'refused')
      setError(errorMessage(result.error));
    else if (result.outcome === 'changed') {
      setMode(null);
      await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
      setError(translate('changed'));
    } else setError(translate('unconfirmed'));
  }
  const submit = form.handleSubmit(async (values) => {
    if (!mode) return;
    setError('');
    if (values.provider === 'lab' && !values.developmentLabId) {
      setError(translate('labRequired'));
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
            {translate('sendToLab')}
          </Button>
        )}
        <Button variant="outline" onClick={() => setMode('markDeveloped')}>
          {translate('markDeveloped')}
        </Button>
      </div>
    );
  return (
    <form
      onSubmit={submit}
      className="w-full max-w-xl space-y-3 rounded-md border p-4"
    >
      <h2 className="font-heading text-lg">
        {mode === 'sendToLab'
          ? translate('sendToLab')
          : translate('markDeveloped')}
      </h2>
      <SelectField
        control={form.control}
        name="provider"
        label={formText('developmentBy')}
        options={[
          { value: 'unknown', label: formText('notRecorded') },
          { value: 'lab', label: formText('providerLab') },
          { value: 'self', label: formText('providerSelf') },
        ]}
      />
      {provider === 'lab' && (
        <LabChoiceField
          control={form.control}
          name="developmentLabId"
          label={formText('lab')}
          currentLabId={roll.developmentLabId}
          onAddLab={saveDraft}
        />
      )}
      {(provider !== 'self' || !!submissionDate) && (
        <DatePickerField
          control={form.control}
          name="submissionDate"
          label={formText('submissionDate')}
          maxDate={todayIsoDate()}
        />
      )}
      <SelectField
        control={form.control}
        name="process"
        label={formText('process')}
        options={[
          { value: null, label: formText('notRecorded') },
          ...FILM_PROCESSES.map((value) => ({
            value,
            label: labels.process(value),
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
        label={formText('pushPull')}
        type="number"
      />
      {(provider !== 'self' || !!negativeCode) && (
        <InputField
          control={form.control}
          name="negativeCode"
          label={formText('negativeCode')}
        />
      )}
      <InputField
        control={form.control}
        name="processingNotes"
        label={formText('processingNotes')}
      />
      {mode === 'markDeveloped' && (
        <>
          <DatePickerField
            control={form.control}
            name="developedDate"
            label={formText('developedDate')}
            maxDate={todayIsoDate()}
          />
          <InputField
            control={form.control}
            name="amount"
            label={formText('processingCost')}
          />
          <InputField
            control={form.control}
            name="currency"
            label={translate('currency')}
          />
        </>
      )}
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
        label={
          mode === 'sendToLab'
            ? translate('saveAsSent')
            : translate('saveAsDeveloped')
        }
        isSaving={action.pending}
        disabled={action.uncertain}
      />
      <Button type="button" variant="outline" onClick={() => setMode(null)}>
        {translate('cancel')}
      </Button>
    </form>
  );
}
