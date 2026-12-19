'use client';

import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';

/** What became of the camera just added, when it could not be chosen. */
export function NewCameraNotice({
  unavailableCamera,
  retryCamera,
}: {
  unavailableCamera: string;
  retryCamera?: () => void;
}) {
  const translate = useTranslations('filmRolls.loading');
  return (
    <>
      {unavailableCamera && (
        <p role="alert" className="text-xs">
          {translate('cameraUnavailable', { camera: unavailableCamera })}
        </p>
      )}
      {retryCamera && (
        <div role="alert" className="flex items-center gap-2 text-xs">
          {translate('camerasFailed')}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retryCamera}
          >
            {translate('retry')}
          </Button>
        </div>
      )}
    </>
  );
}
