import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  type FilmProcess,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
  getDefaultShootingIso,
  createFilmRollsSchema,
  updateFilmRollSchema,
  type CreateFilmRollsBody,
  type FilmRoll,
  type FilmStock,
} from '@roll-bound/contracts';

import { useEditSave } from '#/shared/hooks/use-edit-save';
import {
  apiRequest,
  ApiError,
  isNotFound,
  isRefusal,
} from '#/shared/lib/api-client';

const path = '/api/film-rolls';
export const rollsQuery = {
  queryKey: ['film-rolls'],
  queryFn: () => apiRequest<FilmRoll[]>(path),
};
const stocksQuery = {
  queryKey: ['film-stocks'],
  queryFn: () => apiRequest<FilmStock[]>('/api/film-stocks'),
};
const blank = {
  filmStockId: '',
  format: '',
  quantity: '1',
  exposureCapacity: '',
  notes: '',
  receivedDate: '',
  source: '',
  amount: '',
  currency: '',
  expiryYear: '',
  expiryMonth: '',
  shootingIso: '',
  process: '',
  loadedDate: '',
  unloadedDate: '',
  exposedFrames: '',
  shootingNotes: '',
};
type Values = typeof blank;
const num = (value: string) => (value ? Number(value) : null);
function fields(values: Values) {
  return {
    filmStockId: values.filmStockId,
    format: values.format as CreateFilmRollsBody['format'],
    exposureCapacity: num(values.exposureCapacity),
    notes: values.notes || null,
    receivedDate: values.receivedDate || null,
    source: values.source || null,
    purchasePrice:
      values.amount && values.currency
        ? { amount: values.amount, currency: values.currency }
        : null,
    expiryYear: num(values.expiryYear),
    expiryMonth: num(values.expiryMonth),
    shootingIso: num(values.shootingIso),
    process: (values.process || null) as FilmProcess | null,
  };
}

function valuesOf(roll: FilmRoll): Values {
  return {
    filmStockId: roll.filmStockId,
    format: roll.format,
    quantity: '1',
    exposureCapacity: roll.exposureCapacity?.toString() ?? '',
    notes: roll.notes ?? '',
    receivedDate: roll.receivedDate ?? '',
    source: roll.source ?? '',
    amount: roll.purchasePrice?.amount ?? '',
    currency: roll.purchasePrice?.currency ?? '',
    expiryYear: roll.expiryYear?.toString() ?? '',
    expiryMonth: roll.expiryMonth?.toString() ?? '',
    shootingIso: roll.shootingIso?.toString() ?? '',
    process: roll.process ?? '',
    loadedDate: roll.loading?.loadedDate ?? '',
    unloadedDate: roll.loading?.unloadedDate ?? '',
    exposedFrames: roll.loading?.exposedFrames?.toString() ?? '',
    shootingNotes: roll.loading?.shootingNotes ?? '',
  };
}
export function useRollList() {
  return useQuery(rollsQuery);
}
export function useRoll(id: string) {
  return useQuery({
    queryKey: ['film-rolls', id],
    queryFn: () => apiRequest<FilmRoll>(`${path}/${id}`),
  });
}
export function useRollForm(existing?: FilmRoll, filmStockId?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const stocks = useQuery(stocksQuery);
  const archivedStock = useQuery({
    queryKey: ['film-stock', existing?.filmStockId],
    queryFn: () =>
      apiRequest<FilmStock>(`/api/film-stocks/${existing!.filmStockId}`),
    enabled:
      !!existing &&
      !!stocks.data &&
      !stocks.data.some((stock) => stock.id === existing.filmStockId),
  });
  const allStocks = [
    ...(stocks.data ?? []),
    ...(archivedStock.data ? [archivedStock.data] : []),
  ];
  const ids = useRef<string[]>([]);
  const isoEdited = useRef(false);
  const [error, setError] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [idConflict, setIdConflict] = useState(false);
  const [needsResolution, setNeedsResolution] = useState(false);
  const pending = useRef<{
    values: Values;
    body: ReturnType<typeof fields>;
  } | null>(null);
  const form = useForm<Values>({
    defaultValues: existing
      ? valuesOf(existing)
      : { ...blank, filmStockId: filmStockId ?? '' },
  });
  const stockId = form.watch('filmStockId');
  const process = form.watch('process');
  const selected = allStocks.find((stock) => stock.id === stockId);
  const formats = useMemo(() => {
    if (!selected) return [];
    return selected.formatFamily === 'still'
      ? selected.formats.length
        ? selected.formats
        : STILL_FILM_FORMATS
      : selected.motionPictureFormats.length
        ? selected.motionPictureFormats
        : MOTION_PICTURE_FILM_FORMATS;
  }, [selected]);
  useEffect(() => {
    if (!selected) return;
    const current = form.getValues('format');
    if (!existing && !form.getFieldState('process').isDirty) {
      const recommendation =
        selected.processRecommendations.length === 1
          ? selected.processRecommendations[0]!.process
          : '';
      if (form.getValues('process') !== recommendation)
        form.setValue('process', recommendation);
    }
    if (
      !(formats as readonly string[]).includes(current) &&
      !(
        existing &&
        selected.id === existing.filmStockId &&
        current === existing.format
      )
    )
      form.setValue('format', formats.length === 1 ? formats[0]! : '');
    if (!existing && !isoEdited.current) {
      const iso = getDefaultShootingIso(
        selected.boxIso,
        (process || null) as FilmProcess | null,
        selected.processRecommendations
      );
      form.setValue('shootingIso', iso?.toString() ?? '');
    }
  }, [selected, process, existing, form, formats]);
  const mutation = useMutation({
    mutationFn: async (values: Values) => {
      if (!!values.amount !== !!values.currency)
        throw new Error('Enter both price and currency, or leave both empty.');
      const body = fields(values);
      if (existing)
        return [
          await apiRequest<FilmRoll>(`${path}/${existing.id}`, {
            method: 'PUT',
            body: { ...body, expectedVersion: existing.version },
          }),
        ];
      const count = Number(values.quantity);
      if (!Number.isInteger(count) || count < 1 || count > 100)
        throw new Error('Quantity must be between 1 and 100.');
      if (ids.current.length !== count)
        ids.current = Array.from({ length: count }, () => crypto.randomUUID());
      const parsed = createFilmRollsSchema.safeParse({
        ...body,
        ids: ids.current,
      });
      if (!parsed.success)
        throw new Error(
          parsed.error.issues[0]?.message ?? 'Check the roll fields.'
        );
      const { ids: _ids, ...normalized } = parsed.data;
      pending.current = { values, body: normalized };
      return apiRequest<FilmRoll[]>(path, {
        method: 'POST',
        body: parsed.data,
      });
    },
  });
  async function finish(saved: FilmRoll[], values: Values) {
    pending.current = null;
    setUnconfirmed(false);
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    form.reset(values);
    router.push(
      existing
        ? `/film/rolls/${existing.id}`
        : `/film/rolls?view=roll&added=${saved.map((roll) => roll.id).join(',')}`
    );
  }
  const fallback: FilmRoll = {
    id: '00000000-0000-4000-8000-000000000000',
    shortId: '000000',
    loading: null,
    createdAt: new Date(0).toISOString(),
    status: 'inStock',
    version: 1,
    stock: {
      id: '00000000-0000-4000-8000-000000000000',
      brand: '',
      name: '',
      manufacturer: null,
      filmType: null,
      status: 'active',
    },
    ...fields(blank),
  };
  const edit = useEditSave({
    item: existing ?? fallback,
    noun: 'film roll',
    title: (item) => `${item.stock.brand} ${item.stock.name}`,
    form,
    toValues: valuesOf,
    toItem: (base, values) => {
      const { expectedVersion: _version, ...normalized } =
        updateFilmRollSchema.parse({
          ...fields(values),
          expectedVersion: base.version,
        });
      return {
        ...base,
        ...normalized,
        loading: base.loading
          ? {
              ...base.loading,
              loadedDate: values.loadedDate || null,
              unloadedDate: values.unloadedDate || null,
              exposedFrames: num(values.exposedFrames),
              shootingNotes: values.shootingNotes || null,
            }
          : null,
      };
    },
    update: (item) =>
      apiRequest<FilmRoll>(`${path}/${item.id}`, {
        method: 'PUT',
        body: {
          ...fields(valuesOf(item)),
          expectedVersion: item.version,
          ...(item.loading
            ? {
                loading: {
                  cameraId: item.loading.cameraId,
                  loadedDate: item.loading.loadedDate,
                  unloadedDate: item.loading.unloadedDate,
                  exposedFrames: item.loading.exposedFrames,
                  shootingNotes: item.loading.shootingNotes,
                },
              }
            : {}),
        },
      }),
    fetchLatest: (id) => apiRequest<FilmRoll>(`${path}/${id}`),
    groupsOf: () => [
      ['filmStockId', 'format'],
      ['amount', 'currency'],
      ['expiryYear', 'expiryMonth'],
    ],
    describe: (_field, value) =>
      typeof value === 'string'
        ? value || 'Not recorded'
        : JSON.stringify(value),
    onSaved: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
      router.push(`/film/rolls/${saved.id}`);
    },
    onRefused: (failure) => setError(failure.message),
    setMessage: (message) => setError(message?.text ?? ''),
  });
  const submit = form.handleSubmit(async (values) => {
    setError('');
    if (existing) {
      if (!!values.amount !== !!values.currency) {
        setError('Enter both price and currency, or leave both empty.');
        return;
      }
      const parsed = updateFilmRollSchema.safeParse({
        ...fields(values),
        expectedVersion: existing.version,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Check the roll fields.');
        return;
      }
      await edit.save(values);
      return;
    }
    if (unconfirmed) {
      const results = await Promise.allSettled(
        ids.current.map((id) => apiRequest<FilmRoll>(`${path}/${id}`))
      );
      const missing = results.filter(
        (result) => result.status === 'rejected' && isNotFound(result.reason)
      );
      const failed = results.some(
        (result) => result.status === 'rejected' && !isNotFound(result.reason)
      );
      if (failed) {
        setError('The save is still unconfirmed. Try checking again.');
        return;
      }
      if (missing.length === results.length) {
        try {
          await finish(await mutation.mutateAsync(values), values);
        } catch (failure) {
          if (failure instanceof ApiError && failure.code === 'ID_IN_USE') {
            setNeedsResolution(true);
            setError(
              'An ID became unavailable. Check each roll before deciding how to proceed.'
            );
          } else setError('The save is still unconfirmed. Try checking again.');
        }
        return;
      }
      if (missing.length) {
        setNeedsResolution(true);
        setError(
          'Some IDs already belong to rolls. Your draft is unchanged; check the rolls before taking further action.'
        );
        return;
      }
      const saved = results.map(
        (result) => (result as PromiseFulfilledResult<FilmRoll>).value
      );
      const wanted = pending.current?.body ?? fields(values);
      const matches = saved.every((roll) =>
        Object.entries(wanted).every(
          ([key, value]) =>
            JSON.stringify(roll[key as keyof FilmRoll]) ===
            JSON.stringify(value)
        )
      );
      if (matches) await finish(saved, values);
      else {
        setNeedsResolution(true);
        setError(
          'Some IDs belong to different rolls. Your draft is unchanged; check the rolls before taking further action.'
        );
      }
      return;
    }

    try {
      await finish(await mutation.mutateAsync(values), values);
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 'ID_IN_USE') {
        setIdConflict(true);
        setError(
          'An ID is already in use. Generate new IDs to keep this draft and try again.'
        );
      } else if (!(failure instanceof ApiError) && pending.current) {
        setUnconfirmed(true);
        setError(
          'The save could not be confirmed. Check the saved roll before retrying.'
        );
      } else
        setError(
          failure instanceof Error ? failure.message : 'The save failed.'
        );
    }
  });
  return {
    form,
    stocks: { ...stocks, data: allStocks },
    selected,
    formats,
    submit,
    error,
    edit,
    unconfirmed: existing ? edit.isUnconfirmed : unconfirmed,
    idConflict,
    recoveryIds: needsResolution ? ids.current : [],
    startNewBatch: () => {
      if (
        !window.confirm(
          'The earlier request may still complete. Starting a new batch could create duplicate rolls. Continue?'
        )
      )
        return;
      ids.current = [];
      pending.current = null;
      setUnconfirmed(false);
      setNeedsResolution(false);
      setError('');
    },
    resetIds: () => {
      ids.current = [];
      pending.current = null;
      setIdConflict(false);
      setError('');
    },
    saving: mutation.isPending || edit.isSending,
    markIsoEdited: () => {
      isoEdited.current = true;
    },
  };
}

export function useRollDelete(roll: FilmRoll, leaveAfter: boolean) {
  const router = useRouter();
  const client = useQueryClient();
  const [target, setTarget] = useState(roll);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!pending && !uncertain && roll.version !== target.version)
      setTarget(roll);
  }, [roll, target.version, pending, uncertain]);
  async function deleted() {
    await client.invalidateQueries({ queryKey: ['film-rolls'] });
    if (leaveAfter) router.push('/film/rolls');
  }
  async function check() {
    try {
      const latest = await apiRequest<FilmRoll>(`${path}/${target.id}`);
      if (latest.version !== target.version) {
        setTarget(latest);
        setUncertain(false);
        setNotice(
          'This roll changed elsewhere. Review it before deleting again.'
        );
        await client.invalidateQueries({ queryKey: ['film-rolls'] });
      } else {
        setUncertain(true);
        setNotice(
          'Deletion is unconfirmed. Check again or retry with the same version.'
        );
      }
    } catch (failure) {
      if (isNotFound(failure)) await deleted();
      else {
        setUncertain(true);
        setNotice('Deletion is unconfirmed. Check again.');
      }
    }
  }
  async function remove() {
    if (
      !window.confirm(
        `Permanently delete ${target.stock.brand} ${target.stock.name} · ${target.format}?`
      )
    )
      return;
    setPending(true);
    try {
      await apiRequest(
        `${path}/${target.id}?expectedVersion=${target.version}`,
        { method: 'DELETE' }
      );
      await deleted();
    } catch (failure) {
      if (isRefusal(failure) && !uncertain) setNotice(failure.message);
      else await check();
    } finally {
      setPending(false);
    }
  }
  async function checkAgain() {
    setPending(true);
    try {
      await check();
    } finally {
      setPending(false);
    }
  }
  return { remove, checkAgain, pending, uncertain, notice };
}
