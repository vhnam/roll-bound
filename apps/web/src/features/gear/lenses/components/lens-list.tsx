'use client';

import { useRef } from 'react';

import { AddLensButton } from '@/features/gear/lenses/components/add-lens-button';
import { DeleteLensDialog } from '@/features/gear/lenses/components/delete-lens-dialog';
import { EmptyResult } from '@/features/gear/lenses/components/empty-result';
import { LensListControls } from '@/features/gear/lenses/components/lens-list-controls';
import { LensTable } from '@/features/gear/lenses/components/lens-table';
import { NoLenses } from '@/features/gear/lenses/components/no-lenses';
import { useLensList } from '@/features/gear/lenses/hooks/use-lens-list';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

const PLACEHOLDER_ROWS = 5;

/** The Lenses screen: the photographer's standalone lenses. */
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
        {/* With no lenses, the empty state holds the add button instead. */}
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
          <LensListControls list={list} searchRef={searchRef} onClear={clear} />
          {list.rows.length > 0 ? (
            <LensTable list={list} />
          ) : (
            <EmptyResult list={list} onClear={clear} />
          )}
        </>
      )}

      <DeleteLensDialog
        deletion={list.deletion}
        onMarkNoLongerOwned={list.changeOwnership}
      />
    </div>
  );
}
