'use client';

import { IconAperture } from '@tabler/icons-react';
import { useRef } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import {
  DeleteGearDialog,
  EmptyResult,
  GearListControls,
} from '#/features/gear/common';
import { AddLensButton } from '#/features/gear/lenses/components/add-lens-button';
import { LensTable } from '#/features/gear/lenses/components/lens-table';
import { NoLenses } from '#/features/gear/lenses/components/no-lenses';
import { useLensList } from '#/features/gear/lenses/hooks/use-lens-list';

const PLACEHOLDER_ROWS = 5;

export function LensList() {
  const list = useLensList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.clear();
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-lg">Lenses</h1>
        {!(list.status === 'ready' && !list.hasGear) && <AddLensButton />}
      </div>

      {list.status === 'loading' && (
        <div
          role="status"
          className="flex flex-col gap-2"
          aria-busy="true"
          aria-label="Loading lenses"
        >
          {Array.from({ length: PLACEHOLDER_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-11 w-full" />
          ))}
        </div>
      )}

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

      {list.status === 'ready' && !list.hasGear && <NoLenses />}

      {list.status === 'ready' && list.hasGear && (
        <>
          <GearListControls
            list={list}
            plural="lenses"
            searchRef={searchRef}
            onClear={clear}
          />
          {list.rows.length > 0 ? (
            <LensTable list={list} />
          ) : (
            <EmptyResult
              list={list}
              plural="lenses"
              icon={<IconAperture aria-hidden />}
              onClear={clear}
            />
          )}
        </>
      )}

      <DeleteGearDialog
        deletion={list.deletion}
        noun="lens"
        onMarkNoLongerOwned={list.changeOwnership}
      />
    </div>
  );
}
