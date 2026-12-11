'use client';

import { IconAperture } from '@tabler/icons-react';
import { useRef } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';

import {
  DeleteGearDialog,
  EmptyResult,
  GearListControls,
} from '#/features/gear/common';
import { AddLensButton } from '#/features/gear/lenses/components/add-lens-button';
import { LensTable } from '#/features/gear/lenses/components/lens-table';
import { NoLenses } from '#/features/gear/lenses/components/no-lenses';
import { useLensList } from '#/features/gear/lenses/hooks/use-lens-list';
import { ListSkeleton } from '#/shared/components/list-skeleton';

export function LensList() {
  const list = useLensList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      {/* Sticky, as the header of the add and edit screens is, so Add lens stays in reach. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background px-6 py-3">
        <h1 className="font-heading text-lg">Lenses</h1>
        <AddLensButton />
      </div>
      <div className="flex flex-col gap-4 p-6">
        {list.status === 'loading' && <ListSkeleton label="Loading lenses" />}

        {list.status === 'error' && (
          <Alert variant="destructive">
            <AlertDescription>Couldn't load your lenses.</AlertDescription>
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
            plural="lenses"
            searchRef={searchRef}
            onClear={clear}
          >
            {!list.hasGear ? (
              <NoLenses />
            ) : list.rows.length > 0 ? (
              <LensTable list={list} />
            ) : (
              <EmptyResult
                list={list}
                plural="lenses"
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
