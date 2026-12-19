import { useEffect, useState } from 'react';

type List = {
  isFetchedAfterMount: boolean;
  isSuccess: boolean;
  isFetching: boolean;
  isError: boolean;
  refetch: () => unknown;
};

/**
 * The camera saved from a picker, held until the refreshed lists say if it can
 * be chosen. `choose` puts it in the form.
 */
export function useNewCamera(
  cameras: List,
  rolls: List,
  options: { value: string; label: string; disabled: boolean }[],
  choose: (cameraId: string) => void
) {
  const [newCameraId, setNewCameraId] = useState('');
  const [unavailableCamera, setUnavailableCamera] = useState('');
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
    else choose(newCameraId);
    // Only when the lists arrive.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [newCameraId, listsFresh]);
  return {
    expectCamera: setNewCameraId,
    /** A choice made now stands: a saved camera still on its way no longer applies. */
    forgetNewCamera: () => {
      setNewCameraId('');
      setUnavailableCamera('');
    },
    unavailableCamera,
    retryCamera:
      newCameraId && (cameras.isError || rolls.isError)
        ? () => void Promise.all([cameras.refetch(), rolls.refetch()])
        : undefined,
  };
}
