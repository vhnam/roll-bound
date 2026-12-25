import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { type ComponentType, useMemo, useRef } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import {
  type FilmProcess,
  formatsOfStock,
  type CreateFilmRollsBody,
  type FilmRoll,
  type FilmStock,
} from '@roll-bound/contracts';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { useNewCamera } from '#/features/film-rolls/hooks/use-new-camera';
import { useOptionText } from '#/features/film-rolls/hooks/use-option-text';
import { cameraOptions } from '#/features/film-rolls/lib/camera-options';
import { camerasQuery } from '#/features/gear/cameras/queries';

import { useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { apiRequest, type ApiError } from '#/shared/lib/api-client';
import { addScreenUrl, saveReturnDraft } from '#/shared/lib/form/return-draft';
import { useReturnDraft } from '#/shared/lib/form/use-return-draft';
import { rollsQuery } from '#/shared/lib/rolls-query';
import { useAccountId } from '#/shared/providers/account-provider';

export const rollsPath = '/api/film-rolls';
export const stocksQuery = {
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
export const scanFields = (scan: ScanDraft) => ({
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
export const blank = {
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
type RollIssue = (field: keyof Values, message: string) => void;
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
export function rollFields(values: Values) {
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

export function loadingFields(values: Values, wasOpen: boolean) {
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

/** The rules of the fields. Each screen adds what only it sends and checks. */
export function rollFormSchema({
  hasSavedLoading,
  checksProcessing,
  parseRequest,
  check,
}: {
  hasSavedLoading: boolean;
  checksProcessing: (values: Values) => boolean;
  /** The request the values would send, checked against the api's schema. */
  parseRequest: (
    values: Values
  ) => { success: true } | { success: false; error: z.ZodError };
  check?: (values: Values, issue: RollIssue) => void;
}) {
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
      const issue: RollIssue = (field, message) =>
        context.addIssue({ code: 'custom', path: [field], message });
      check?.(values, issue);
      if (values.amount && !/^\d+(\.\d+)?$/.test(values.amount))
        issue('amount', 'gear.validation.amountFormat');
      if (values.amount && !values.currency)
        issue('currency', 'filmRolls.validation.currencyRequired');
      if (values.currency && !values.amount)
        issue('amount', 'filmRolls.validation.priceRequired');
      const shown = sectionsFor(values.status);
      if (checksProcessing(values)) {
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
        !hasSavedLoading &&
        !values.cameraId &&
        shown.shooting &&
        (values.status === 'loaded' || hasDetails)
      )
        issue('cameraId', 'filmRolls.validation.cameraRequired');
      const result = parseRequest(values);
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
        (hasSavedLoading || shown.shooting) &&
        values.status !== 'loaded' &&
        values.loadedDate &&
        values.unloadedDate &&
        values.unloadedDate < values.loadedDate
      ) {
        issue('unloadedDate', 'filmRolls.validation.unloadedBeforeLoaded');
      }
    });
}

/** What Add rolls and Edit roll both do with the form's values. */
export function useRollFields({
  form,
  rollPath,
  rollId,
  archivedStock,
  hasSavedCamera = false,
  setError,
}: {
  form: UseFormReturn<RollFormValues>;
  /** This screen's URL, where a saved draft comes back to. */
  rollPath: string;
  rollId?: string;
  /** A stock the list leaves out. */
  archivedStock?: FilmStock;
  hasSavedCamera?: boolean;
  setError: (message: string) => void;
}) {
  const translate = useTranslations('filmRolls');
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const stocks = useQuery(stocksQuery);
  const allStocks = [
    ...(stocks.data ?? []),
    ...(archivedStock ? [archivedStock] : []),
  ];
  const isoEdited = useRef(false);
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
    { closed: statusChoice !== 'loaded', rollId }
  );
  const newCamera = useNewCamera(cameras, rolls, cameraChoices, (id) =>
    form.setValue('cameraId', id, { shouldDirty: true })
  );
  useReturnDraft<{
    values: Values;
    isoEdited: boolean;
    scanIndex?: number;
    developmentLab?: boolean;
  }>(
    rollPath,
    (draft, added) => {
      isoEdited.current = draft.isoEdited;
      if (
        draft.scanIndex !== undefined &&
        draft.values.scans[draft.scanIndex]
      ) {
        const scan = draft.values.scans[draft.scanIndex]!;
        scan.labId = added.get('labId') ?? scan.labId;
        scan.scannerId = added.get('scannerId') ?? scan.scannerId;
      }
      if (draft.developmentLab)
        draft.values.developmentLabId =
          added.get('labId') ?? draft.values.developmentLabId;
      form.reset(draft.values, { keepDefaultValues: true });
      const stock = added.get('filmStockId');
      if (stock) form.setValue('filmStockId', stock, { shouldDirty: true });
      newCamera.expectCamera(added.get('cameraId') ?? '');
    },
    () => setError(translate('draftRestoreFailed'))
  );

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
      router.push(addScreenUrl(screen, rollPath));
  }
  const stockId = useWatch({ control: form.control, name: 'filmStockId' });
  const selected = allStocks.find((stock) => stock.id === stockId);
  const formats = useMemo(() => {
    if (!selected) return [];
    return formatsOfStock(selected);
  }, [selected]);
  function showRefusal(failure: ApiError) {
    const errors = Object.entries(failure.fields ?? {});
    let first = true;
    for (const [path] of errors) {
      const name = path.split('.').at(-1) as keyof Values;
      // A saved record's camera is plain text, so its refusal shows above the form.
      if (!fieldNames.has(name) || (name === 'cameraId' && hasSavedCamera))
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
  return {
    cameraChoices,
    newCamera,
    addCamera: () => leaveToAdd('/gear/cameras/new'),
    saveLabDraft,
    addFilmStock: () => leaveToAdd('/film/stocks/new'),
    saveScanDraft,
    stocks: { ...stocks, data: allStocks },
    selected,
    formats,
    isoEdited,
    markIsoEdited: () => {
      isoEdited.current = true;
    },
    showRefusal,
  };
}
