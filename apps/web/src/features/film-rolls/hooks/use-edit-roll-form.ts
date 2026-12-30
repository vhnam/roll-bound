import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { type BaseSyntheticEvent, useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { updateFilmRollSchema, type FilmRoll } from '@roll-bound/contracts';

import {
  invalidateRollLists,
  rollsPath,
  useRollFields,
} from '#/features/film-rolls/hooks/use-roll-fields';
import {
  loadingFields,
  rollFields,
  type RollFormValues,
  scanFields,
  sectionsFor,
} from '#/features/film-rolls/lib/roll-values';
import { rollFormSchema } from '#/features/film-rolls/schema/roll-form.schema';

import { useEditSave, useSaveMessages } from '#/shared/hooks/use-edit-save';
import { apiRequest } from '#/shared/lib/api-client';

/** The loading record an edit sends: the saved one, or one being added. */
const editedLoading = (
  values: RollFormValues,
  existing: FilmRoll,
  wasOpen = !!existing.loading?.open
) =>
  existing.loading || (values.cameraId && values.status !== 'inStock')
    ? { ...loadingFields(values, wasOpen), lensIds: values.lensIds }
    : undefined;

/** The loading record as the edited roll will show it. */
function editedItem(
  values: RollFormValues,
  base: FilmRoll,
  wasOpen: boolean
): FilmRoll['loading'] {
  const edited = editedLoading(values, base, wasOpen);
  if (!edited) return null;
  const { lensIds, ...loading } = edited;
  return {
    // A record being added has no id or camera title yet.
    id: '',
    cameraTitle: '',
    cameraFormat: '',
    cameraMountName: null,
    ...base.loading,
    ...loading,
    // An added lens has no recorded name until the server saves it.
    lenses: lensIds.map(
      (id) =>
        base.loading?.lenses.find((lens) => lens.id === id) ?? {
          id,
          title: '',
          mountName: null,
        }
    ),
    open: values.status === 'loaded',
  };
}

function valuesOf(roll: FilmRoll): RollFormValues {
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
    lensIds: roll.loading?.lenses.map((lens) => lens.id) ?? [],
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
export function useEditRollForm(existing: FilmRoll) {
  const translate = useTranslations('filmRolls');
  const saveMessages = useSaveMessages();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const schema = useMemo(
    () =>
      rollFormSchema({
        hasSavedLoading: !!existing.loading,
        // Edit roll shows every section.
        checksProcessing: () => true,
        parseRequest: (values) =>
          updateFilmRollSchema.safeParse({
            ...rollFields(values),
            expectedVersion: existing.version,
            scans: values.scans.map(scanFields),
            loading: editedLoading(values, existing),
          }),
      }),
    [existing]
  );
  const form = useForm<RollFormValues>({
    resolver: zodResolver(schema),
    defaultValues: valuesOf(existing),
  });
  const fields = useRollFields({
    form,
    rollPath: `/film/rolls/${existing.id}/edit`,
    rollId: existing.id,
    savedStockId: existing.filmStockId,
    hasSavedCamera: !!existing.loading,
    setError,
  });
  const { selected, formats } = fields;
  const status = useWatch({ control: form.control, name: 'status' });
  // Keeps the format valid for the chosen stock; the roll's own always is.
  useEffect(() => {
    if (!selected) return;
    const current = form.getValues('format');
    if (
      !formats.includes(current) &&
      !(selected.id === existing.filmStockId && current === existing.format)
    )
      form.setValue('format', formats.length === 1 ? formats[0]! : '');
  }, [selected, existing, form, formats]);
  const edit = useEditSave({
    item: existing,
    noun: translate('noun'),
    title: (item) => `${item.stock.brand} ${item.stock.name}`,
    form,
    toValues: valuesOf,
    toItem: (base, values) => {
      const { expectedVersion: _version, ...normalized } =
        updateFilmRollSchema.parse({
          ...rollFields(values),
          expectedVersion: base.version,
        });
      // The roll the draft started from may have been open when `base` no longer is.
      const wasOpen = !!(existing.loading?.open || base.loading?.open);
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
        loading: editedItem(values, base, wasOpen),
      };
    },
    update: (item) =>
      apiRequest<FilmRoll>(`${rollsPath}/${item.id}`, {
        method: 'PUT',
        body: {
          ...rollFields(valuesOf(item)),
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
                  lensIds: item.loading.lenses.map((lens) => lens.id),
                },
              }
            : {}),
        },
      }),
    fetchLatest: (id) => apiRequest<FilmRoll>(`${rollsPath}/${id}`),
    groupsOf: () => [
      ['filmStockId', 'format'],
      ['amount', 'currency'],
      ['expiryYear', 'expiryMonth'],
      ['costAmount', 'costCurrency'],
      ['provider', 'developmentLabId'],
      ['status', 'cameraId', 'lensIds', 'loadedDate', 'unloadedDate'],
    ],
    describe: (_field, value) =>
      typeof value === 'string'
        ? value || translate('notRecorded')
        : JSON.stringify(value),
    onSaved: (saved) => {
      void invalidateRollLists(queryClient);
      router.push(`/film/rolls/${saved.id}`);
    },
    onRefused: fields.showRefusal,
    setMessage: (message) => setError(message?.text ?? ''),
  });
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(
      async (values) => {
        setError('');
        await edit.save(values);
      },
      () => setError(saveMessages.checkFields.text)
    )(event);
  return {
    ...fields,
    form,
    submit,
    error,
    edit,
    unconfirmed: edit.isUnconfirmed,
    saving: edit.isSending,
    roll: existing,
    statusLabel: translate('form.statusCorrection'),
    statusHelp: translate('form.statusCorrectionHelp'),
    // The roll keeps its own stock and format, archived or not.
    stockChoices: fields.stocks.data.filter(
      (stock) => stock.status === 'active' || stock.id === existing.filmStockId
    ),
    hiddenFormat:
      selected?.id === existing.filmStockId &&
      !(formats as readonly string[]).includes(existing.format)
        ? existing.format
        : undefined,
    takesQuantity: false,
    hasSavedLoading: !!existing.loading,
    sections: {
      shooting: !!existing.loading || sectionsFor(status).shooting,
      processing: true,
      scan: true,
    },
    isLocked: edit.isSending || edit.isBlocked,
    isSubmitBlocked: edit.isBlocked,
  };
}
