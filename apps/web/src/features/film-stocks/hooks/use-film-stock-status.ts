import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import {
  useFilmStockWorkspace,
  workspaceStockQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  type FilmStock,
  useUpdateFilmStockMutation,
} from '#/features/film-stocks/queries';
import {
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import { signInAction } from '#/shared/components/auth/sign-in-link';
import { settle } from '#/shared/hooks/use-confirmed-action';
import { useListMessage } from '#/shared/hooks/use-list-message';
import { isRefusal, isSessionEnded } from '#/shared/lib/api-client';

/** The length of the row's fade, which the table's `duration-200` matches. */
const LEAVE_MS = 200;

export function useFilmStockStatus({
  fadeRestored = false,
}: {
  /** Restoring takes the row out of the list, so it fades first. */
  fadeRestored?: boolean;
} = {}) {
  const workspace = useFilmStockWorkspace();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  // Waits before the list is read again, so the counts change as the row goes.
  const { mutateAsync: update } = useUpdateFilmStockMutation(async (input) => {
    const result = await workspace.updateStock(input);
    if (
      fadeRestored &&
      result.status === 'active' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setLeaving((current) => new Set(current).add(result.id));
      await new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
    }
    return result;
  });
  const messages = useListMessage();
  const inFlight = useRef(new Set<string>());
  // Restores and archives known not to have saved.
  const rejected = useRef(new Set<string>());
  const [unsettled, setUnsettled] = useState<
    ReadonlyMap<string, () => Promise<void>>
  >(new Map());
  const [confirming, setConfirming] = useState<FilmStock | null>(null);
  const [blocked, setBlocked] = useState<ReadonlySet<string>>(new Set());
  function block(id: string, value: boolean) {
    setBlocked((current) => {
      const next = new Set(current);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function saved(
    stock: FilmStock,
    previous: FilmStock['status'],
    offerUndo: boolean
  ) {
    block(stock.id, false);
    setLeaving((current) => {
      const next = new Set(current);
      next.delete(stock.id);
      return next;
    });
    setUnsettled((current) => {
      const next = new Map(current);
      next.delete(stock.id);
      return next;
    });
    messages.show({
      title:
        stock.status === 'archived'
          ? 'Film stock archived.'
          : 'Film stock restored.',
      type: 'success',
      action: offerUndo
        ? { label: 'Undo', onClick: () => void save(stock, previous, false) }
        : undefined,
    });
  }

  async function check(
    before: FilmStock,
    target: FilmStock['status'],
    offerUndo: boolean
  ) {
    const result = await settle({
      version: before.version,
      read: () =>
        queryClient.fetchQuery(workspaceStockQuery(workspace, before.id)),
      isDone: (latest) => latest.status === target,
    });
    if (result.outcome === 'saved') {
      // The list was last read before the change was confirmed.
      await queryClient.invalidateQueries({ queryKey: workspace.queryKey });
      // settle read the stock here, so `latest` is set.
      saved(result.latest!, before.status, offerUndo);
    } else if (result.outcome === 'changed') {
      rejected.current.add(before.id);
      block(before.id, false);
      setUnsettled((current) => {
        const next = new Map(current);
        next.delete(before.id);
        return next;
      });
      messages.show({
        title:
          'This film stock changed on another device. Choose the action again.',
        type: 'error',
      });
    } else if (isSessionEnded(result.error)) {
      messages.show({
        title: 'Change not confirmed. Sign in, then check again.',
        type: 'error',
        action: signInAction,
      });
    } else {
      messages.show({
        title: 'Change not confirmed. It may still take effect.',
        type: 'error',
        action: {
          label: 'Check again',
          onClick: () => void check(before, target, offerUndo),
        },
      });
    }
  }

  async function save(
    before: FilmStock,
    target: FilmStock['status'],
    offerUndo: boolean
  ) {
    if (inFlight.current.has(before.id)) return;
    inFlight.current.add(before.id);
    rejected.current.delete(before.id);
    block(before.id, true);
    messages.close();
    try {
      const result = await update({
        id: before.id,
        ...toFilmStockFields(toFilmStockFormValues(before)),
        status: target,
        expectedVersion: before.version,
      });
      saved(result, before.status, offerUndo);
    } catch (error) {
      if (isRefusal(error)) {
        rejected.current.add(before.id);
        block(before.id, false);
        messages.show({
          title: `Could not change this film stock. ${error.message}`,
          type: 'error',
          action: isSessionEnded(error) ? signInAction : undefined,
        });
      } else {
        setUnsettled((current) =>
          new Map(current).set(before.id, () =>
            check(before, target, offerUndo)
          )
        );
        await check(before, target, offerUndo);
      }
    } finally {
      inFlight.current.delete(before.id);
    }
  }

  return {
    isRejected: (id: string) => rejected.current.has(id),
    isLeaving: (id: string) => leaving.has(id),
    isPending: (id: string) => blocked.has(id),
    isUnconfirmed: (id: string) => unsettled.has(id),
    checkAgain: (id: string) => void unsettled.get(id)?.(),
    confirming,
    cancelArchive: () => setConfirming(null),
    confirmArchive: () => {
      if (confirming) void save(confirming, 'archived', true);
      setConfirming(null);
    },
    changeStatus: (stock: FilmStock) => {
      if (stock.status === 'active' && workspace.confirmArchive)
        setConfirming(stock);
      else
        void save(
          stock,
          stock.status === 'active' ? 'archived' : 'active',
          true
        );
    },
  };
}

export type FilmStockStatusActions = ReturnType<typeof useFilmStockStatus>;
