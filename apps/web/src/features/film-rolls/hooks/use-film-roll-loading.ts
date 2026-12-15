import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type BaseSyntheticEvent, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import type { Camera, FilmRoll } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { apiRequest, isRefusal } from '#/shared/lib/api-client';

export function useFilmRollLoading(roll: FilmRoll) {
  const sessionId = useRef<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const pendingBody = useRef<Record<string, unknown> | null>(null);
  const queryClient = useQueryClient();
  const cameras = useQuery({
    queryKey: ['cameras'],
    queryFn: () => apiRequest<Camera[]>('/api/gear/cameras'),
  });
  const rolls = useQuery({
    queryKey: ['film-rolls'],
    queryFn: () => apiRequest<FilmRoll[]>('/api/film-rolls'),
  });
  const form = useForm({
    defaultValues: {
      cameraId: '',
      backFormatConfirmed: false,
      loadedDate: '',
      unloadedDate: '',
      exposedFrames: '',
      shootingNotes: '',
      shootingIso: roll.shootingIso?.toString() ?? '',
    },
  });
  const cameraId = useWatch({ control: form.control, name: 'cameraId' });
  const selectedCamera = cameras.data?.find((camera) => camera.id === cameraId);
  const needsBackConfirmation =
    selectedCamera?.format === 'perBack' || selectedCamera?.format === 'other';
  useEffect(() => {
    form.setValue('backFormatConfirmed', false);
  }, [cameraId, form]);
  const options = (cameras.data ?? [])
    .map((camera) => {
      const loaded = rolls.data?.find(
        (item) => item.loading?.cameraId === camera.id && item.loading.open
      );
      const compatible =
        camera.format === 'perBack' ||
        camera.format === 'other' ||
        camera.format === roll.format ||
        (camera.format === '35mm' && roll.format === '135');
      const reason =
        camera.ownership !== 'owned'
          ? 'Previously owned'
          : !compatible
            ? 'Incompatible format'
            : loaded
              ? `Has ${loaded.stock.brand} ${loaded.stock.name} loaded`
              : '';
      return {
        value: camera.id,
        label: `${camera.nickname ?? `${camera.brand} ${camera.model}`}${reason ? ` — ${reason}` : ''}`,
        disabled: !!reason,
        favorite: camera.favorite,
      };
    })
    .sort(
      (first, second) =>
        Number(first.disabled) - Number(second.disabled) ||
        Number(second.favorite) - Number(first.favorite)
    );
  const mutation = useMutation({
    mutationFn: (body: object) =>
      apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}/actions`, {
        method: 'POST',
        body,
      }),
  });
  async function finish() {
    pendingBody.current = null;
    setUncertain(false);
    await queryClient.invalidateQueries({ queryKey: ['film-rolls'] });
    await queryClient.invalidateQueries({ queryKey: ['cameras'] });
    await queryClient.invalidateQueries({ queryKey: ['camera-sessions'] });
    setEditing(false);
  }
  function saved() {
    toast.add({
      title: roll.status === 'inStock' ? 'Roll loaded.' : 'Roll unloaded.',
      type: 'success',
    });
  }
  async function check() {
    const body = pendingBody.current;
    if (!body) return;
    try {
      const latest = await apiRequest<FilmRoll>(`/api/film-rolls/${roll.id}`);
      const matched =
        latest.version === roll.version + 1 &&
        (body.action === 'load'
          ? latest.status === 'loaded' && latest.loading?.id === body.sessionId
          : latest.status === 'exposed' &&
            latest.loading?.exposedFrames === body.exposedFrames &&
            latest.loading?.unloadedDate === body.unloadedDate &&
            latest.loading?.shootingNotes === body.shootingNotes);
      if (matched) {
        await finish();
        saved();
        return;
      }
      if (latest.version !== roll.version) {
        await finish();
        setError('This roll changed elsewhere. Review it before trying again.');
        return;
      }
      setUncertain(true);
      setError('The save could not be confirmed. Check again before retrying.');
    } catch {
      setUncertain(true);
      setError('The save could not be confirmed. Check again before retrying.');
    }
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
        setError('Confirm that the camera back matches the roll format.');
        return;
      }
      const body =
        roll.status === 'inStock'
          ? {
              action: 'load',
              sessionId: (sessionId.current ??= crypto.randomUUID()),
              expectedVersion: roll.version,
              cameraId: values.cameraId,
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
      pendingBody.current = body;
      try {
        await mutation.mutateAsync(body);
        await finish();
        saved();
      } catch (failure) {
        if (isRefusal(failure)) {
          pendingBody.current = null;
          setError(failure.message);
        } else await check();
      }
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
    needsBackConfirmation,
    submit,
    pending: mutation.isPending,
    uncertain,
    check,
  };
}
