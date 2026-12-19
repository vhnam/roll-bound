import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  type BaseSyntheticEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import {
  type FilmProcess,
  formatsOfStock,
  getDefaultShootingIso,
  createFilmRollsSchema,
  updateFilmRollSchema,
  type CreateFilmRollsBody,
  type FilmRoll,
  type FilmStock,
} from '@roll-bound/contracts';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { useNewCamera } from '#/features/film-rolls/hooks/use-new-camera';
import { useOptionText } from '#/features/film-rolls/hooks/use-option-text';
import { cameraOptions } from '#/features/film-rolls/lib/camera-options';
import { camerasQuery } from '#/features/gear/cameras/queries';

import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useEditSave, useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import {
  apiRequest,
  ApiError,
  isNotFound,
  isRefusal,
} from '#/shared/lib/api-client';
import {
  saveReturnDraft,
  takeReturnDraft,
} from '#/shared/lib/form/return-draft';
import { rollsQuery } from '#/shared/lib/rolls-query';
import { useAccountId } from '#/shared/providers/account-provider';

const path = '/api/film-rolls';
const stocksQuery = {
  queryKey: ['film-stocks'],
  queryFn: () => apiRequest<FilmStock[]>('/api/film-stocks'),
};
const scanDraftSchema = z.object({
  id: z.string(),
  method: z.string(),
  provider: z.string(),
  labId: z.string(),
  scannerId: z.string(),
  scanDate: z.string(),
  amount: z.string(),
  currency: z.string(),
  notes: z.string(),
});
export type ScanDraft = z.infer<typeof scanDraftSchema>;
const scanFields = (scan: ScanDraft) => ({
  id: scan.id,
  method: scan.method as FilmRoll['scans'][number]['method'],
  labId: scan.provider === 'lab' ? scan.labId || null : null,
  selfScanned: scan.provider === 'self',
  scannerId: scan.method === 'scanner' ? scan.scannerId || null : null,
  scanDate: scan.scanDate || null,
  cost:
    scan.amount || scan.currency
      ? { amount: scan.amount, currency: scan.currency }
      : null,
  notes: scan.notes || null,
});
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
  status: 'inStock',
  cameraId: '',
  /** Who develops: 'unknown', 'lab' or 'self'. */
  provider: 'unknown',
  developmentLabId: '',
  submissionDate: '',
  pushPull: '0',
  negativeCode: '',
  processingNotes: '',
  developedDate: '',
  costAmount: '',
  costCurrency: '',
  scans: [] as ScanDraft[],
};
export type RollFormValues = typeof blank;
type Values = RollFormValues;
const num = (value: string) => (value ? Number(value) : null);

/** The fields a feature cannot own itself; the route supplies them. */
export type RollFormSlots = {
  Scans: ComponentType<{
    form: UseFormReturn<RollFormValues>;
    roll?: FilmRoll;
    saveDraft: (index: number) => boolean;
  }>;
  LabField: ComponentType<{
    form: UseFormReturn<RollFormValues>;
    roll?: FilmRoll;
    saveDraft: () => boolean;
  }>;
};

/** The sections Add rolls shows for a status. Edit roll shows them all. */
export function sectionsFor(status: string) {
  const developed = status === 'developed' || status === 'discarded';
  return {
    shooting: status !== 'inStock',
    processing: developed || status === 'sentToLab',
    scan: developed,
  };
}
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
    status: values.status as FilmRoll['status'],
    developmentLabId:
      values.provider === 'lab' ? values.developmentLabId || null : null,
    selfDeveloped: values.provider === 'self',
    submissionDate: values.submissionDate || null,
    pushPull: Number(values.pushPull),
    negativeCode: values.negativeCode || null,
    processingNotes: values.processingNotes || null,
    developedDate: values.developedDate || null,
    processingCost:
      values.costAmount || values.costCurrency
        ? { amount: values.costAmount, currency: values.costCurrency }
        : null,
  };
}

function loadingFields(values: Values, wasOpen: boolean) {
  const isOpen = values.status === 'loaded';
  return {
    cameraId: values.cameraId,
    loadedDate: values.loadedDate || null,
    // The photographer's own day closes the record; the server does not know it.
    unloadedDate: isOpen
      ? null
      : values.unloadedDate || (wasOpen ? todayIsoDate() : null),
    exposedFrames: num(values.exposedFrames),
    shootingNotes: values.shootingNotes || null,
  };
}

/** What Add rolls sends: only the sections its status shows. */
function newRollFields(values: Values) {
  const shown = sectionsFor(values.status);
  const body = fields(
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

/** The loading record an edit sends: the saved one, or one being added. */
const editedLoading = (
  values: Values,
  existing: FilmRoll,
  wasOpen = !!existing.loading?.open
) =>
  existing.loading || (values.cameraId && values.status !== 'inStock')
    ? loadingFields(values, wasOpen)
    : undefined;

const fieldNames = new Set<keyof Values>(
  Object.keys(blank) as (keyof Values)[]
);
const validationMessages: Partial<Record<keyof Values, string>> = {
  filmStockId: 'filmRolls.validation.stockRequired',
  format: 'filmRolls.validation.formatInvalid',
  exposureCapacity: 'filmRolls.validation.capacityRange',
  expiryYear: 'filmRolls.validation.expiryYearRange',
  expiryMonth: 'filmRolls.validation.monthInvalid',
  shootingIso: 'filmRolls.validation.isoRange',
  exposedFrames: 'filmRolls.validation.framesRange',
};

function rollFormSchema(existing?: FilmRoll) {
  return z
    .object({
      filmStockId: z.string(),
      format: z.string(),
      quantity: z.string(),
      exposureCapacity: z.string(),
      notes: z.string(),
      receivedDate: z.string(),
      source: z.string(),
      amount: z.string(),
      currency: z.string(),
      expiryYear: z.string(),
      expiryMonth: z.string(),
      shootingIso: z.string(),
      process: z.string(),
      loadedDate: z.string(),
      unloadedDate: z.string(),
      exposedFrames: z.string(),
      shootingNotes: z.string(),
      status: z.string(),
      cameraId: z.string(),
      provider: z.string(),
      developmentLabId: z.string(),
      submissionDate: z.string(),
      pushPull: z.string(),
      negativeCode: z.string(),
      processingNotes: z.string(),
      developedDate: z.string(),
      costAmount: z.string(),
      costCurrency: z.string(),
      scans: z.array(scanDraftSchema),
    })
    .superRefine((values, context) => {
      const issue = (field: keyof Values, message: string) =>
        context.addIssue({ code: 'custom', path: [field], message });
      if (
        !existing &&
        values.status !== 'loaded' &&
        (!/^\d+$/.test(values.quantity) ||
          Number(values.quantity) < 1 ||
          Number(values.quantity) > 100)
      ) {
        issue('quantity', 'filmRolls.validation.quantityRange');
      }
      if (values.amount && !/^\d+(\.\d+)?$/.test(values.amount))
        issue('amount', 'gear.validation.amountFormat');
      if (values.amount && !values.currency)
        issue('currency', 'filmRolls.validation.currencyRequired');
      if (values.currency && !values.amount)
        issue('amount', 'filmRolls.validation.priceRequired');
      const shown = sectionsFor(values.status);
      if (existing || shown.processing) {
        if (values.provider === 'lab' && !values.developmentLabId)
          issue('developmentLabId', 'filmRolls.validation.labRequired');
        if (!!values.costAmount !== !!values.costCurrency)
          issue(
            values.costAmount ? 'costCurrency' : 'costAmount',
            'filmRolls.validation.costBoth'
          );
      }
      const hasDetails =
        values.loadedDate ||
        values.unloadedDate ||
        values.exposedFrames ||
        values.shootingNotes;
      if (
        !existing?.loading &&
        !values.cameraId &&
        shown.shooting &&
        (values.status === 'loaded' || hasDetails)
      )
        issue('cameraId', 'filmRolls.validation.cameraRequired');
      const result = existing
        ? updateFilmRollSchema.safeParse({
            ...fields(values),
            expectedVersion: existing.version,
            scans: values.scans.map(scanFields),
            loading: editedLoading(values, existing),
          })
        : createFilmRollsSchema.safeParse({
            ...newRollFields(values),
            ids: ['00000000-0000-4000-8000-000000000000'],
          });
      if (!result.success) {
        for (const problem of result.error.issues) {
          const path = problem.path.map(String);
          const name =
            path[0] === 'processingCost'
              ? path[1] === 'currency'
                ? 'costCurrency'
                : 'costAmount'
              : path[0] === 'purchasePrice'
                ? path[1]
                : path[0] === 'loading'
                  ? path[1]
                  : path[0];
          const field = name as keyof Values;
          if (fieldNames.has(field))
            issue(
              field,
              problem.message === 'Enter an expiry year.'
                ? 'filmRolls.validation.expiryYearRequired'
                : (validationMessages[field] ?? 'validation.invalidField')
            );
        }
      }
      const today = todayIsoDate();
      for (const field of [
        'receivedDate',
        'loadedDate',
        'unloadedDate',
        'submissionDate',
        'developedDate',
      ] as const) {
        if (values[field] && values[field] > today) {
          issue(field, 'filmRolls.validation.dateFuture');
        }
      }
      if (
        (existing?.loading || sectionsFor(values.status).shooting) &&
        values.status !== 'loaded' &&
        values.loadedDate &&
        values.unloadedDate &&
        values.unloadedDate < values.loadedDate
      ) {
        issue('unloadedDate', 'filmRolls.validation.unloadedBeforeLoaded');
      }
    });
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
    status: roll.status,
    cameraId: roll.loading?.cameraId ?? '',
    provider: roll.selfDeveloped
      ? 'self'
      : roll.developmentLabId
        ? 'lab'
        : 'unknown',
    developmentLabId: roll.developmentLabId ?? '',
    submissionDate: roll.submissionDate ?? '',
    pushPull: String(roll.pushPull),
    negativeCode: roll.negativeCode ?? '',
    processingNotes: roll.processingNotes ?? '',
    developedDate: roll.developedDate ?? '',
    costAmount: roll.processingCost?.amount ?? '',
    costCurrency: roll.processingCost?.currency ?? '',
    scans: roll.scans.map((scan) => ({
      id: scan.id,
      method: scan.method,
      provider: scan.selfScanned ? 'self' : scan.labId ? 'lab' : 'unknown',
      labId: scan.labId ?? '',
      scannerId: scan.scannerId ?? '',
      scanDate: scan.scanDate ?? '',
      amount: scan.cost?.amount ?? '',
      currency: scan.cost?.currency ?? '',
      notes: scan.notes ?? '',
    })),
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
export function useRollForm(
  existing?: FilmRoll,
  filmStockId?: string,
  resumeRoll = false
) {
  const translate = useTranslations('filmRolls');
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const params = useSearchParams();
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
  const [today] = useState(todayIsoDate);
  const [error, setError] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [idConflict, setIdConflict] = useState(false);
  const [recoveryIds, setRecoveryIds] = useState<string[]>([]);
  const pending = useRef<{
    values: Values;
    body: ReturnType<typeof newRollFields>;
  } | null>(null);
  const schema = useMemo(() => rollFormSchema(existing), [existing]);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: existing
      ? valuesOf(existing)
      : { ...blank, filmStockId: filmStockId ?? '', receivedDate: today },
  });
  const rollPath = existing
    ? `/film/rolls/${existing.id}/edit`
    : '/film/rolls/new';
  const accountId = useAccountId();
  const cameras = useQuery(camerasQuery);
  const rolls = useQuery(rollsQuery);
  const optionText = useOptionText();
  const [formatChoice, statusChoice] = useWatch({
    control: form.control,
    name: ['format', 'status'],
  });
  const cameraChoices = cameraOptions(
    cameras.data ?? [],
    rolls.data ?? [],
    formatChoice,
    optionText.camera,
    { closed: statusChoice !== 'loaded', rollId: existing?.id }
  );
  const newCamera = useNewCamera(cameras, rolls, cameraChoices, (id) =>
    form.setValue('cameraId', id, { shouldDirty: true })
  );
  const restored = useRef(false);
  useEffect(() => {
    if (!resumeRoll || restored.current) return;
    restored.current = true;
    try {
      const draft = takeReturnDraft<{
        values: Values;
        isoEdited: boolean;
        scanIndex?: number;
        developmentLab?: boolean;
      }>(accountId, rollPath);
      if (!draft) return;
      isoEdited.current = draft.isoEdited;
      if (
        draft.scanIndex !== undefined &&
        draft.values.scans[draft.scanIndex]
      ) {
        const scan = draft.values.scans[draft.scanIndex]!;
        scan.labId = params.get('labId') ?? scan.labId;
        scan.scannerId = params.get('scannerId') ?? scan.scannerId;
      }
      if (draft.developmentLab)
        draft.values.developmentLabId =
          params.get('labId') ?? draft.values.developmentLabId;
      form.reset(draft.values, { keepDefaultValues: true });
      if (filmStockId) {
        form.setValue('filmStockId', filmStockId, { shouldDirty: true });
      }
      newCamera.expectCamera(params.get('cameraId') ?? '');
    } catch {
      // The effect syncs with sessionStorage, an external system.
      // oxlint-disable-next-line react/set-state-in-effect
      setError(translate('draftRestoreFailed'));
    }
    // Once per visit, guarded by the ref.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // The whole form, kept while another screen adds something for it.
  function keepDraft(
    extra: { scanIndex?: number; developmentLab?: boolean },
    failure: 'draftSaveFailed' | 'draftStorageFailed' = 'draftSaveFailed'
  ) {
    try {
      saveReturnDraft(accountId, rollPath, {
        values: form.getValues(),
        isoEdited: isoEdited.current,
        ...extra,
      });
      return true;
    } catch {
      setError(translate(failure));
      return false;
    }
  }
  const saveScanDraft = (scanIndex: number) => keepDraft({ scanIndex });
  const saveLabDraft = () => keepDraft({ developmentLab: true });
  function leaveToAdd(screen: string) {
    if (keepDraft({}, 'draftStorageFailed'))
      router.push(`${screen}?returnToRoll=${encodeURIComponent(rollPath)}`);
  }
  const stockId = useWatch({ control: form.control, name: 'filmStockId' });
  const process = useWatch({ control: form.control, name: 'process' });
  const selected = allStocks.find((stock) => stock.id === stockId);
  const formats = useMemo(() => {
    if (!selected) return [];
    return formatsOfStock(selected);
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
      !formats.includes(current) &&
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
        throw new Error('price and currency');
      if (existing)
        return [
          await apiRequest<FilmRoll>(`${path}/${existing.id}`, {
            method: 'PUT',
            body: { ...fields(values), expectedVersion: existing.version },
          }),
        ];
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
    void queryClient.invalidateQueries({ queryKey: camerasQuery.queryKey });
    void queryClient.invalidateQueries({ queryKey: ['camera-sessions'] });
    form.reset(values);
    router.push(
      existing
        ? `/film/rolls/${existing.id}`
        : // Open the tab that holds the new rolls.
          `/film/rolls?view=roll${values.status === 'inStock' ? '' : `&status=${values.status}`}&added=${saved.map((roll) => roll.id).join(',')}`
    );
  }
  const fallback: FilmRoll = {
    id: '00000000-0000-4000-8000-000000000000',
    shortId: '000000',
    loading: null,
    scans: [],
    developmentLabName: null,
    createdAt: new Date(0).toISOString(),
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
  function showRefusal(failure: ApiError) {
    const errors = Object.entries(failure.fields ?? {});
    let first = true;
    for (const [path] of errors) {
      const name = path.split('.').at(-1) as keyof Values;
      // A saved record's camera is plain text, so its refusal shows above the form.
      if (!fieldNames.has(name) || (name === 'cameraId' && existing?.loading))
        continue;
      // The api's English reason is never shown.
      form.setError(
        name,
        { message: 'validation.invalidField' },
        { shouldFocus: first }
      );
      first = false;
    }
    setError(
      first
        ? saveMessages.refused(errorMessage(failure)).text
        : saveMessages.checkFields.text
    );
  }
  const edit = useEditSave({
    item: existing ?? fallback,
    noun: translate('noun'),
    title: (item) => `${item.stock.brand} ${item.stock.name}`,
    form,
    toValues: valuesOf,
    toItem: (base, values) => {
      const { expectedVersion: _version, ...normalized } =
        updateFilmRollSchema.parse({
          ...fields(values),
          expectedVersion: base.version,
        });
      // The roll the draft started from may have been open when `base` no longer is.
      const wasOpen = !!(existing?.loading?.open || base.loading?.open);
      return {
        ...base,
        ...normalized,
        scans: values.scans.map((scan) => ({
          ...scanFields(scan),
          labName:
            base.scans.find((item) => item.id === scan.id)?.labName ?? null,
          labStatus:
            base.scans.find((item) => item.id === scan.id)?.labStatus ?? null,
          scannerName:
            base.scans.find((item) => item.id === scan.id)?.scannerName ?? null,
          scannerStatus:
            base.scans.find((item) => item.id === scan.id)?.scannerStatus ??
            null,
        })),
        loading: editedLoading(values, base, wasOpen)
          ? {
              // A record being added has no id or camera title yet.
              id: '',
              cameraTitle: '',
              cameraFormat: '',
              cameraMountName: null,
              lensId: null,
              lensTitle: null,
              lensMountName: null,
              ...base.loading,
              ...editedLoading(values, base, wasOpen)!,
              open: values.status === 'loaded',
            }
          : null,
      };
    },
    update: (item) =>
      apiRequest<FilmRoll>(`${path}/${item.id}`, {
        method: 'PUT',
        body: {
          ...fields(valuesOf(item)),
          scans: valuesOf(item).scans.map(scanFields),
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
      ['costAmount', 'costCurrency'],
      ['provider', 'developmentLabId'],
      ['status', 'cameraId', 'loadedDate', 'unloadedDate'],
    ],
    describe: (_field, value) =>
      typeof value === 'string'
        ? value || translate('notRecorded')
        : JSON.stringify(value),
    onSaved: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
      void queryClient.invalidateQueries({ queryKey: camerasQuery.queryKey });
      void queryClient.invalidateQueries({ queryKey: ['camera-sessions'] });
      router.push(`/film/rolls/${saved.id}`);
    },
    onRefused: showRefusal,
    setMessage: (message) => setError(message?.text ?? ''),
  });
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(
      async (values) => {
        setError('');
        if (existing) {
          await edit.save(values);
          return;
        }
        if (unconfirmed) {
          const results = await Promise.allSettled(
            ids.current.map((id) => apiRequest<FilmRoll>(`${path}/${id}`))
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
            showRefusal(failure);
          } else if (!(failure instanceof ApiError) && pending.current) {
            setUnconfirmed(true);
            setError(translate('couldNotConfirm'));
          } else setError(translate('saveFailed'));
        }
      },
      () => setError(saveMessages.checkFields.text)
    )(event);
  return {
    form,
    cameraChoices,
    newCamera,
    addCamera: () => leaveToAdd('/gear/cameras/new'),
    saveLabDraft,
    addFilmStock: () => leaveToAdd('/film/stocks/new'),
    saveScanDraft,
    stocks: { ...stocks, data: allStocks },
    selected,
    formats,
    submit,
    error,
    edit,
    unconfirmed: existing ? edit.isUnconfirmed : unconfirmed,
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
    saving: mutation.isPending || edit.isSending,
    markIsoEdited: () => {
      isoEdited.current = true;
    },
  };
}

export function useRollDelete(roll: FilmRoll, leaveAfter: boolean) {
  const translate = useTranslations('filmRolls');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const client = useQueryClient();
  const [target, setTarget] = useState(roll);
  const [notice, setNotice] = useState('');
  const action = useConfirmedAction({
    version: target.version,
    read: () => apiRequest<FilmRoll>(`${path}/${target.id}`),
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
          title: `${target.stock.brand} ${target.stock.name} · ${target.format}`,
        })
      )
    )
      return;
    await conclude(
      await action.run(() =>
        apiRequest(`${path}/${target.id}?expectedVersion=${target.version}`, {
          method: 'DELETE',
        })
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
