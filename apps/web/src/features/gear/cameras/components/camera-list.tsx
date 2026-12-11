'use client';

import { IconCamera } from '@tabler/icons-react';
import { useRef } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { AddCameraButton } from '#/features/gear/cameras/components/add-camera-button';
import { CameraTable } from '#/features/gear/cameras/components/camera-table';
import { NoCameras } from '#/features/gear/cameras/components/no-cameras';
import { useCameraList } from '#/features/gear/cameras/hooks/use-camera-list';
import {
  DeleteGearDialog,
  EmptyResult,
  GearListControls,
} from '#/features/gear/common';

const PLACEHOLDER_ROWS = 5;

export function CameraList() {
  const list = useCameraList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-lg">Cameras</h1>
        {!(list.status === 'ready' && !list.hasGear) && <AddCameraButton />}
      </div>

      {list.status === 'loading' && (
        <div
          role="status"
          className="flex flex-col gap-2"
          aria-busy="true"
          aria-label="Loading cameras"
        >
          {Array.from({ length: PLACEHOLDER_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-11 w-full" />
          ))}
        </div>
      )}

      {list.status === 'error' && (
        <Alert variant="destructive">
          <AlertDescription>Couldn't load your cameras.</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={list.isRetrying}
              onClick={list.retry}
            >
              {list.isRetrying ? 'Retrying…' : 'Retry'}
            </Button>
          </AlertAction>
        </Alert>
      )}

      {list.status === 'ready' && !list.hasGear && <NoCameras />}

      {list.status === 'ready' && list.hasGear && (
        <>
          <GearListControls
            list={list}
            plural="cameras"
            searchRef={searchRef}
            onClear={clear}
          />
          {list.rows.length > 0 ? (
            <CameraTable list={list} />
          ) : (
            <EmptyResult
              list={list}
              plural="cameras"
              icon={<IconCamera aria-hidden />}
              onClear={clear}
            />
          )}
        </>
      )}

      <DeleteGearDialog
        deletion={list.deletion}
        noun="camera"
        onMarkNoLongerOwned={list.changeOwnership}
      />
    </div>
  );
}
