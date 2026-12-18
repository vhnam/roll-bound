'use client';

import { IconCamera } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { CameraTable } from '#/features/gear/cameras/components/camera-table';
import {
  ADD_CAMERA_ID,
  CAMERAS_PATH,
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
import { rememberReturn } from '#/shared/lib/list/list-return';

export function CameraList() {
  const translate = useTranslations('cameras.list');
  const list = useCameraList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      <ListHeader title={translate('title')}>
        <AddLinkButton
          id={ADD_CAMERA_ID}
          href={NEW_CAMERA_PATH}
          label={translate('add')}
          onClick={(event) => {
            if (
              event.button === 0 &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              rememberReturn({
                path: CAMERAS_PATH,
                itemId: null,
                scrollY: window.scrollY,
                isNew: false,
              });
            }
          }}
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {list.status === 'loading' && (
          <ListSkeleton label={translate('loading')} />
        )}

        {list.status === 'error' && (
          <ListLoadError
            message={translate('loadFailed')}
            isRetrying={list.isRetrying}
            onRetry={list.retry}
          />
        )}

        {list.status === 'ready' && (
          <GearListControls
            list={list}
            noun="camera"
            searchRef={searchRef}
            onClear={clear}
          >
            {!list.hasGear ? (
              <EmptyList
                icon={<IconCamera aria-hidden />}
                title={translate('emptyTitle')}
                description={translate('emptyDescription')}
              />
            ) : list.rows.length > 0 ? (
              <CameraTable list={list} />
            ) : (
              <EmptyResult
                list={list}
                noun="camera"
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
