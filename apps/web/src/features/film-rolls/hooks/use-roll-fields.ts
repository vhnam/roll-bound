import { type QueryClient, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { type ComponentType, useMemo, useRef } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import {
  formatsOfStock,
  type FilmRoll,
  type FilmStock,
} from '@roll-bound/contracts';

import { useNewCamera } from '#/features/film-rolls/hooks/use-new-camera';
import { useOptionText } from '#/features/film-rolls/hooks/use-option-text';
import { cameraOptions } from '#/features/film-rolls/lib/camera-options';
import {
  fieldNames,
  type RollFormValues,
} from '#/features/film-rolls/lib/roll-values';
import { camerasQuery } from '#/features/gear/cameras/queries';

import { useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { apiRequest, type ApiError } from '#/shared/lib/api-client';
import { addScreenUrl, saveReturnDraft } from '#/shared/lib/form/return-draft';
import { useReturnDraft } from '#/shared/lib/form/use-return-draft';
import { rollsQuery } from '#/shared/lib/rolls-query';
import { useAccountId } from '#/shared/providers/account-provider';

export const rollsPath = '/api/film-rolls';
const stocksQuery = {
  queryKey: ['film-stocks'],
  queryFn: () => apiRequest<FilmStock[]>('/api/film-stocks'),
};
/** Every list a saved roll changes. Resolves when the rolls are read again. */
export function invalidateRollLists(queryClient: QueryClient) {
  const rolls = queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
  void queryClient.invalidateQueries({ queryKey: camerasQuery.queryKey });
  void queryClient.invalidateQueries({ queryKey: ['camera-sessions'] });
  return rolls;
}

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

/** What Add rolls and Edit roll both do with the form's values. */
export function useRollFields({
  form,
  rollPath,
  rollId,
  savedStockId,
  hasSavedCamera = false,
  setError,
}: {
  form: UseFormReturn<RollFormValues>;
  /** This screen's URL, where a saved draft comes back to. */
  rollPath: string;
  rollId?: string;
  /** The saved roll's stock, read on its own when the list leaves it out. */
  savedStockId?: string;
  hasSavedCamera?: boolean;
  setError: (message: string) => void;
}) {
  const translate = useTranslations('filmRolls');
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const stocks = useQuery(stocksQuery);
  const archivedStock = useQuery({
    queryKey: ['film-stock', savedStockId],
    queryFn: () => apiRequest<FilmStock>(`/api/film-stocks/${savedStockId}`),
    enabled:
      !!savedStockId &&
      !!stocks.data &&
      !stocks.data.some((stock) => stock.id === savedStockId),
  });
  const allStocks = [
    ...(stocks.data ?? []),
    ...(archivedStock.data ? [archivedStock.data] : []),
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
    values: RollFormValues;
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
      const name = path.split('.').at(-1) as keyof RollFormValues;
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
