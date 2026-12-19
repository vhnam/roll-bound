import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { type BaseSyntheticEvent, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import type { FilmRoll } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { useOptionText } from '#/features/film-rolls/hooks/use-option-text';
import { cameraOptions } from '#/features/film-rolls/lib/camera-options';
import { lensOptions } from '#/features/film-rolls/lib/lens-options';
import { camerasQuery } from '#/features/gear/cameras/queries';
import { lensesQuery } from '#/features/gear/lenses/queries';

import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { apiRequest } from '#/shared/lib/api-client';
import {
  saveReturnDraft,
  takeReturnDraft,
} from '#/shared/lib/form/return-draft';
import { rollsQuery } from '#/shared/lib/rolls-query';
import { useAccountId } from '#/shared/providers/account-provider';

export function useFilmRollLoading(roll: FilmRoll) {
  const translate = useTranslations('filmRolls.loading');
  const errorMessage = useErrorMessage();
  const saveMessages = useSaveMessages();
  const optionText = useOptionText();
  const sessionId = useRef<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const cameras = useQuery(camerasQuery);
  const rolls = useQuery(rollsQuery);
  const lenses = useQuery(lensesQuery);
  const defaultValues = {
    cameraId: '',
    lensId: '',
    showOtherMounts: false,
    backFormatConfirmed: false,
    loadedDate: '',
    unloadedDate: '',
    exposedFrames: '',
    shootingNotes: '',
    shootingIso: roll.shootingIso?.toString() ?? '',
  };
  const form = useForm({ defaultValues });
  const cameraId = useWatch({ control: form.control, name: 'cameraId' });
  const selectedCamera = cameras.data?.find((camera) => camera.id === cameraId);
  const needsBackConfirmation =
    selectedCamera?.format === 'perBack' || selectedCamera?.format === 'other';
  // The camera saved from the picker, until the refreshed lists say if it can be chosen.
  const [newCameraId, setNewCameraId] = useState('');
  const [unavailableCamera, setUnavailableCamera] = useState('');
  // Runs after the form holds the new camera; `previous` is the one it replaced.
  function changeCamera(previous = cameraId) {
    // A choice made now stands: a saved camera still on its way no longer applies.
    setNewCameraId('');
    setUnavailableCamera('');
    if (form.getValues('cameraId') === previous) return;
    form.setValue('backFormatConfirmed', false);
    form.setValue('lensId', '');
    form.setValue('showOtherMounts', false);
  }
  // Set only when the checkbox changes: the select clears its value if the list
  // shrinks as a lens is picked.
  const [kept, setKept] = useState({ cameraId: '', lensId: '' });
  const keepChosenLens = () =>
    setKept({ cameraId, lensId: form.getValues('lensId') });
  const showOtherMounts = useWatch({
    control: form.control,
    name: 'showOtherMounts',
  });
  // A fixed camera uses its built-in lens.
  const lensChoice =
    selectedCamera?.lensType === 'interchangeable'
      ? lensOptions(
          lenses.data ?? [],
          selectedCamera,
          showOtherMounts,
          optionText.lens,
          kept.cameraId === cameraId ? kept.lensId : ''
        )
      : null;
  const options = cameraOptions(
    cameras.data ?? [],
    rolls.data ?? [],
    roll.format,
    optionText.camera
  );
  // Add camera and back: the form is kept under this roll's path.
  const router = useRouter();
  const params = useSearchParams();
  const accountId = useAccountId();
  const rollPath = `/film/rolls/${roll.id}`;
  function addCamera() {
    try {
      saveReturnDraft(accountId, rollPath, {
        values: form.getValues(),
        kept,
      });
      router.push(
        `/gear/cameras/new?returnToRoll=${encodeURIComponent(rollPath)}`
      );
    } catch {
      setError(translate('draftStorageFailed'));
    }
  }
  const restored = useRef(false);
  useEffect(() => {
    if (!params.has('resumeRoll') || restored.current) return;
    restored.current = true;
    if (roll.status !== 'inStock') return;
    try {
      const draft = takeReturnDraft<{
        values: typeof defaultValues;
        kept: typeof kept;
      }>(accountId, rollPath);
      if (!draft) return;
      form.reset(draft.values, { keepDefaultValues: true });
      // Restoring browser storage is an external synchronization.
      // oxlint-disable-next-line react/set-state-in-effect
      setKept(draft.kept);
      setEditing(true);
      setNewCameraId(params.get('cameraId') ?? '');
    } catch {
      setError(translate('draftRestoreFailed'));
      setEditing(true);
    }
    // Once per visit, guarded by the ref.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  // Read on this visit, not taken from the cache, which may predate the new camera.
  const listsFresh = [cameras, rolls].every(
    (list) => list.isFetchedAfterMount && list.isSuccess && !list.isFetching
  );
  useEffect(() => {
    if (!newCameraId || !listsFresh) return;
    // Applying what the api answered, once.
    // oxlint-disable-next-line react/set-state-in-effect
    setNewCameraId('');
    const option = options.find((item) => item.value === newCameraId);
    if (!option) return;
    if (option.disabled) setUnavailableCamera(option.label);
    else {
      const previous = form.getValues('cameraId');
      form.setValue('cameraId', newCameraId, { shouldDirty: true });
      changeCamera(previous);
    }
    // Only when the lists arrive.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [newCameraId, listsFresh]);
  const action = useConfirmedAction({
    version: roll.version,
    read: () => apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`),
  });
  async function refreshGear() {
    await queryClient.invalidateQueries({ queryKey: camerasQuery.queryKey });
    await queryClient.invalidateQueries({ queryKey: lensesQuery.queryKey });
  }
  async function finish() {
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    await refreshGear();
    await queryClient.invalidateQueries({ queryKey: ['camera-sessions'] });
    setEditing(false);
  }
  function saved() {
    toast.add({
      title:
        roll.status === 'inStock' ? translate('loaded') : translate('unloaded'),
      type: 'success',
    });
  }
  async function conclude(result: ActionResult<FilmRoll>) {
    if (result.outcome === 'saved') {
      await finish();
      saved();
    } else if (result.outcome === 'changed') {
      await finish();
      setError(translate('changed'));
    } else if (result.outcome === 'refused') {
      const fields = Object.entries(result.error.fields ?? {});
      // The refused lens may be gone, so the next list must not keep it chosen.
      if (fields.some(([name]) => name === 'lensId')) {
        form.setValue('lensId', '');
        await refreshGear();
      }
      for (const [name] of fields)
        form.setError(name as Parameters<typeof form.setError>[0], {
          message: 'validation.invalidField',
        });
      setError(
        fields.length
          ? saveMessages.checkFields.text
          : saveMessages.refused(errorMessage(result.error)).text
      );
    } else setError(translate('unconfirmed'));
  }
  async function check() {
    await conclude(await action.check());
  }
  // A wrapper keeps the refs out of render: the compiler flags handleSubmit's callback otherwise.
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(async (values) => {
      setError('');
      if (
        roll.status === 'inStock' &&
        needsBackConfirmation &&
        !values.backFormatConfirmed
      ) {
        setError(translate('confirmBack'));
        return;
      }
      const body =
        roll.status === 'inStock'
          ? {
              action: 'load',
              sessionId: (sessionId.current ??= crypto.randomUUID()),
              expectedVersion: roll.version,
              cameraId: values.cameraId,
              lensId: lensChoice ? values.lensId || null : null,
              loadedDate: values.loadedDate || null,
              shootingIso: values.shootingIso
                ? Number(values.shootingIso)
                : null,
            }
          : {
              action: 'unload',
              expectedVersion: roll.version,
              unloadedDate: values.unloadedDate || null,
              exposedFrames: values.exposedFrames
                ? Number(values.exposedFrames)
                : null,
              shootingNotes: values.shootingNotes || null,
            };
      const done = (latest: FilmRoll) =>
        body.action === 'load'
          ? latest.status === 'loaded' && latest.loading?.id === body.sessionId
          : latest.status === 'exposed' &&
            latest.loading?.exposedFrames === body.exposedFrames &&
            latest.loading?.unloadedDate === body.unloadedDate &&
            latest.loading?.shootingNotes === body.shootingNotes;
      await conclude(
        await action.run(
          () =>
            apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
              method: 'POST',
              body,
            }),
          done
        )
      );
    })(event);
  function begin() {
    if (roll.status === 'inStock') form.setValue('loadedDate', todayIsoDate());
    setEditing(true);
  }
  return {
    editing,
    begin,
    setEditing,
    error,
    form,
    options,
    lensChoice,
    lenses,
    keepChosenLens,
    changeCamera,
    addCamera,
    unavailableCamera,
    retryCamera:
      newCameraId && (cameras.isError || rolls.isError)
        ? () => void Promise.all([cameras.refetch(), rolls.refetch()])
        : undefined,
    selectedCamera,
    cameras: cameras.data ?? [],
    needsBackConfirmation,
    submit,
    pending: action.pending,
    uncertain: action.uncertain,
    check,
  };
}
