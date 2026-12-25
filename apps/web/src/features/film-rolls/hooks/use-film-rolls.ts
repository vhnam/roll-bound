import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { type BaseSyntheticEvent, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import {
  type FilmProcess,
  getDefaultShootingIso,
  createFilmRollsSchema,
  type FilmRoll,
} from '@roll-bound/contracts';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import {
  blank,
  loadingFields,
  rollFields,
  rollFormSchema,
  type RollFormValues,
  rollsPath,
  scanFields,
  sectionsFor,
  useRollFields,
} from '#/features/film-rolls/hooks/use-roll-fields';
import { camerasQuery } from '#/features/gear/cameras/queries';

import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useLabels } from '#/shared/hooks/use-labels';
import {
  apiRequest,
  ApiError,
  isNotFound,
  isRefusal,
} from '#/shared/lib/api-client';
import { filmRollTitle } from '#/shared/lib/film-roll-title';
import { rollsQuery } from '#/shared/lib/rolls-query';

/** What Add rolls sends: only the sections its status shows. */
function newRollFields(values: RollFormValues) {
  const shown = sectionsFor(values.status);
  const body = rollFields(
    shown.processing
      ? values
      : {
          ...values,
          provider: 'unknown',
          submissionDate: '',
          pushPull: '0',
          negativeCode: '',
          processingNotes: '',
          developedDate: '',
          costAmount: '',
          costCurrency: '',
        }
  );
  return {
    ...body,
    loading:
      shown.shooting && values.cameraId ? loadingFields(values, false) : null,
    scans: shown.scan ? values.scans.map(scanFields) : [],
  };
}

export function useRollList() {
  return useQuery(rollsQuery);
}
export function useRoll(id: string) {
  return useQuery({
    queryKey: ['film-rolls', id],
    queryFn: () => apiRequest<FilmRoll>(`${rollsPath}/${id}`),
  });
}
export function useRollForm(filmStockId?: string) {
  const translate = useTranslations('filmRolls');
  const saveMessages = useSaveMessages();
  const router = useRouter();
  const queryClient = useQueryClient();
  const ids = useRef<string[]>([]);
  const [today] = useState(todayIsoDate);
  const [error, setError] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [idConflict, setIdConflict] = useState(false);
  const [recoveryIds, setRecoveryIds] = useState<string[]>([]);
  const pending = useRef<{
    values: RollFormValues;
    body: ReturnType<typeof newRollFields>;
  } | null>(null);
  const [schema] = useState(() =>
    rollFormSchema({
      hasSavedLoading: false,
      checksProcessing: (values) => sectionsFor(values.status).processing,
      check: (values, issue) => {
        if (
          values.status !== 'loaded' &&
          (!/^\d+$/.test(values.quantity) ||
            Number(values.quantity) < 1 ||
            Number(values.quantity) > 100)
        )
          issue('quantity', 'filmRolls.validation.quantityRange');
      },
      parseRequest: (values) =>
        createFilmRollsSchema.safeParse({
          ...newRollFields(values),
          ids: ['00000000-0000-4000-8000-000000000000'],
        }),
    })
  );
  const form = useForm<RollFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      ...blank,
      filmStockId: filmStockId ?? '',
      receivedDate: today,
    },
  });
  const fields = useRollFields({ form, rollPath: '/film/rolls/new', setError });
  const { selected, formats, isoEdited } = fields;
  const process = useWatch({ control: form.control, name: 'process' });
  useEffect(() => {
    if (!selected) return;
    const current = form.getValues('format');
    if (!form.getFieldState('process').isDirty) {
      const recommendation =
        selected.processRecommendations.length === 1
          ? selected.processRecommendations[0]!.process
          : '';
      if (form.getValues('process') !== recommendation)
        form.setValue('process', recommendation);
    }
    if (!formats.includes(current))
      form.setValue('format', formats.length === 1 ? formats[0]! : '');
    if (!isoEdited.current) {
      const iso = getDefaultShootingIso(
        selected.boxIso,
        (process || null) as FilmProcess | null,
        selected.processRecommendations
      );
      form.setValue('shootingIso', iso?.toString() ?? '');
    }
  }, [selected, process, form, formats, isoEdited]);
  const mutation = useMutation({
    mutationFn: async (values: RollFormValues) => {
      if (!!values.amount !== !!values.currency)
        throw new Error('price and currency');
      const count = values.status === 'loaded' ? 1 : Number(values.quantity);
      if (!Number.isInteger(count) || count < 1 || count > 100)
        throw new Error('quantity');
      if (ids.current.length !== count)
        ids.current = Array.from({ length: count }, () => crypto.randomUUID());
      const parsed = createFilmRollsSchema.safeParse({
        ...newRollFields(values),
        ids: ids.current,
      });
      if (!parsed.success) throw new Error('fields');
      const { ids: _ids, ...normalized } = parsed.data;
      pending.current = { values, body: normalized };
      return apiRequest<FilmRoll[]>(rollsPath, {
        method: 'POST',
        body: parsed.data,
      });
    },
  });
  async function finish(saved: FilmRoll[], values: RollFormValues) {
    pending.current = null;
    setUnconfirmed(false);
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    void queryClient.invalidateQueries({ queryKey: camerasQuery.queryKey });
    void queryClient.invalidateQueries({ queryKey: ['camera-sessions'] });
    form.reset(values);
    // Open the tab that holds the new rolls.
    router.push(
      `/film/rolls?view=roll${values.status === 'inStock' ? '' : `&status=${values.status}`}&added=${saved.map((roll) => roll.id).join(',')}`
    );
  }
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(
      async (values) => {
        setError('');
        if (unconfirmed) {
          const results = await Promise.allSettled(
            ids.current.map((id) => apiRequest<FilmRoll>(`${rollsPath}/${id}`))
          );
          const missing = results.filter(
            (result) =>
              result.status === 'rejected' && isNotFound(result.reason)
          );
          const failed = results.some(
            (result) =>
              result.status === 'rejected' && !isNotFound(result.reason)
          );
          if (failed) {
            setError(translate('stillUnconfirmed'));
            return;
          }
          if (missing.length === results.length) {
            try {
              await finish(await mutation.mutateAsync(values), values);
            } catch (failure) {
              if (failure instanceof ApiError && failure.code === 'ID_IN_USE') {
                setRecoveryIds(ids.current);
                setError(translate('idUnavailable'));
              } else setError(translate('stillUnconfirmed'));
            }
            return;
          }
          if (missing.length) {
            setRecoveryIds(ids.current);
            setError(translate('idsBelongToRolls'));
            return;
          }
          const saved = results.map(
            (result) => (result as PromiseFulfilledResult<FilmRoll>).value
          );
          const wanted = pending.current?.body ?? newRollFields(values);
          const same = (first: unknown, second: unknown) =>
            JSON.stringify(first) === JSON.stringify(second);
          // The server adds ids and camera details to the loading record and scans.
          const matches = saved.every((roll) =>
            Object.entries(wanted).every(([key, value]) => {
              if (key === 'scans')
                return roll.scans.length === (value as unknown[]).length;
              if (key === 'loading' && value)
                return Object.entries(value).every(([name, part]) =>
                  same(roll.loading?.[name as 'cameraId'], part)
                );
              return same(roll[key as keyof FilmRoll], value);
            })
          );
          if (matches) await finish(saved, values);
          else {
            setRecoveryIds(ids.current);
            setError(translate('idsBelongToOthers'));
          }
          return;
        }

        try {
          await finish(await mutation.mutateAsync(values), values);
        } catch (failure) {
          if (failure instanceof ApiError && failure.code === 'ID_IN_USE') {
            setIdConflict(true);
            setError(translate('idInUse'));
          } else if (failure instanceof ApiError && isRefusal(failure)) {
            fields.showRefusal(failure);
          } else if (!(failure instanceof ApiError) && pending.current) {
            setUnconfirmed(true);
            setError(translate('couldNotConfirm'));
          } else setError(translate('saveFailed'));
        }
      },
      () => setError(saveMessages.checkFields.text)
    )(event);
  return {
    ...fields,
    form,
    submit,
    error,
    unconfirmed,
    idConflict,
    recoveryIds,
    startNewBatch: () => {
      if (!window.confirm(translate('newBatchConfirm'))) return;
      ids.current = [];
      pending.current = null;
      setUnconfirmed(false);
      setRecoveryIds([]);
      setError('');
    },
    resetIds: () => {
      ids.current = [];
      pending.current = null;
      setIdConflict(false);
      setError('');
    },
    saving: mutation.isPending,
  };
}

export function useRollDelete(roll: FilmRoll, leaveAfter: boolean) {
  const translate = useTranslations('filmRolls');
  const labels = useLabels();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const client = useQueryClient();
  const [target, setTarget] = useState(roll);
  const [notice, setNotice] = useState('');
  const action = useConfirmedAction({
    version: target.version,
    read: () => apiRequest<FilmRoll>(`${rollsPath}/${target.id}`),
    goneMeansSaved: true,
  });
  if (!action.pending && !action.uncertain && roll.version !== target.version)
    setTarget(roll);
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
      if (leaveAfter) router.push('/film/rolls');
    } else if (result.outcome === 'changed') {
      setTarget(result.latest);
      setNotice(translate('deleteChanged'));
      await client.invalidateQueries({ queryKey: ['film-rolls'] });
    } else if (result.outcome === 'refused')
      setNotice(errorMessage(result.error));
    else setNotice(translate('deleteUnconfirmed'));
  }
  // The table still asks with the browser's dialog; the roll screens confirm in their own.
  async function remove(confirmed = false) {
    if (
      !confirmed &&
      !window.confirm(
        translate('deleteConfirm', {
          title: filmRollTitle(target, labels),
        })
      )
    )
      return;
    await conclude(
      await action.run(() =>
        apiRequest(
          `${rollsPath}/${target.id}?expectedVersion=${target.version}`,
          {
            method: 'DELETE',
          }
        )
      )
    );
  }
  async function checkAgain() {
    await conclude(await action.check());
  }
  return {
    remove,
    checkAgain,
    pending: action.pending,
    uncertain: action.uncertain,
    notice,
  };
}
