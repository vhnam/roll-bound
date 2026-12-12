'use client';

import { IconCamera } from '@tabler/icons-react';
import { useRef } from 'react';

import { CameraTable } from '#/features/gear/cameras/components/camera-table';
import {
  ADD_CAMERA_ID,
  NEW_CAMERA_PATH,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useCameraList } from '#/features/gear/cameras/hooks/use-camera-list';
import {
  DeleteGearDialog,
  EmptyResult,
  GearListControls,
} from '#/features/gear/common';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';

export function CameraList() {
  const list = useCameraList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      <ListHeader title="Cameras">
        <AddLinkButton
          id={ADD_CAMERA_ID}
          href={NEW_CAMERA_PATH}
          label="Add camera"
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {list.status === 'loading' && <ListSkeleton label="Loading cameras" />}

        {list.status === 'error' && (
          <ListLoadError
            message="Couldn't load your cameras."
            isRetrying={list.isRetrying}
            onRetry={list.retry}
          />
        )}

        {list.status === 'ready' && (
          <GearListControls
            list={list}
            plural="cameras"
            searchRef={searchRef}
            onClear={clear}
          >
            {!list.hasGear ? (
              <EmptyList
                icon={<IconCamera aria-hidden />}
                title="No cameras yet"
                description="Add your first camera to see it here."
              />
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
