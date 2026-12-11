'use client';

import { IconCamera } from '@tabler/icons-react';
import { useRef } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';

import { AddCameraButton } from '#/features/gear/cameras/components/add-camera-button';
import { CameraTable } from '#/features/gear/cameras/components/camera-table';
import { NoCameras } from '#/features/gear/cameras/components/no-cameras';
import { useCameraList } from '#/features/gear/cameras/hooks/use-camera-list';
import {
  DeleteGearDialog,
  EmptyResult,
  GearListControls,
} from '#/features/gear/common';
import { ListSkeleton } from '#/shared/components/list-skeleton';

export function CameraList() {
  const list = useCameraList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      {/* Sticky, as the header of the add and edit screens is, so Add camera stays in reach. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background px-6 py-3">
        <h1 className="font-heading text-lg">Cameras</h1>
        <AddCameraButton />
      </div>
      <div className="flex flex-col gap-4 p-6">
        {list.status === 'loading' && <ListSkeleton label="Loading cameras" />}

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

        {list.status === 'ready' && (
          <GearListControls
            list={list}
            plural="cameras"
            searchRef={searchRef}
            onClear={clear}
          >
            {!list.hasGear ? (
              <NoCameras />
            ) : list.rows.length > 0 ? (
              <CameraTable list={list} />
            ) : (
              <EmptyResult
                list={list}
                plural="cameras"
                icon={<IconCamera aria-hidden />}
                onClear={clear}
              />
            )}
          </GearListControls>
        )}

        <DeleteGearDialog
          deletion={list.deletion}
          noun="camera"
          onMarkNoLongerOwned={list.changeOwnership}
        />
      </div>
    </div>
  );
}
