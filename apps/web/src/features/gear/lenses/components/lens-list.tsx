'use client';

import { IconAperture } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import {
  DeleteGearDialog,
  EmptyResult,
  GearListControls,
} from '#/features/gear/common';
import { LensTable } from '#/features/gear/lenses/components/lens-table';
import {
  ADD_LENS_ID,
  LENSES_PATH,
  NEW_LENS_PATH,
} from '#/features/gear/lenses/constants/lenses.constants';
import { useLensList } from '#/features/gear/lenses/hooks/use-lens-list';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { rememberReturn } from '#/shared/lib/list/list-return';

export function LensList() {
  const translate = useTranslations('lenses.list');
  const list = useLensList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      <ListHeader title={translate('title')}>
        <AddLinkButton
          id={ADD_LENS_ID}
          href={NEW_LENS_PATH}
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
                path: LENSES_PATH,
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
            noun="lens"
            searchRef={searchRef}
            onClear={clear}
          >
            {!list.hasGear ? (
              <EmptyList
                icon={<IconAperture aria-hidden />}
                title={translate('emptyTitle')}
                description={translate('emptyDescription')}
              />
            ) : list.rows.length > 0 ? (
              <LensTable list={list} />
            ) : (
              <EmptyResult
                list={list}
                noun="lens"
                icon={<IconAperture aria-hidden />}
                onClear={clear}
              />
            )}
          </GearListControls>
        )}

        <DeleteGearDialog
          deletion={list.deletion}
          noun="lens"
          onMarkNoLongerOwned={list.changeOwnership}
        />
      </div>
    </div>
  );
}
