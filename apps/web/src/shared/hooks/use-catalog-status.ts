import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { useSignInAction } from '#/shared/components/auth/sign-in-link';
import { settle } from '#/shared/hooks/use-confirmed-action';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useListMessage } from '#/shared/hooks/use-list-message';
import { isRefusal, isSessionEnded } from '#/shared/lib/api-client';
import { capitalize } from '#/shared/lib/capitalize';
import type { CatalogItem } from '#/shared/lib/catalog/catalog-scope';

/** The length of the row's fade, which the table's `duration-200` matches. */
const LEAVE_MS = 200;

type Item = { id: string; version: number; status: CatalogItem['status'] };

/**
 * Archive and restore of a catalog item, with Undo, and recovery when the
 * answer to a save is lost.
 */
export function useCatalogStatus<Entry extends Item>({
  noun,
  queryKey,
  update,
  read,
  confirmArchive = false,
  fadeRestored = false,
}: {
  /** The item's translated name in messages, in lower case: "film stock". */
  noun: string;
  /** The cached data that a status change makes stale. */
  queryKey: readonly unknown[];
  /** Saves `item` with `status`, checked against its version. */
  update: (item: Entry, status: Entry['status']) => Promise<Entry>;
  /** Reads the item again, from the server. */
  read: (id: string) => Promise<Entry>;
  /** Archiving asks first. */
  confirmArchive?: boolean;
  /** Restoring takes the row out of the list, so it fades first. */
  fadeRestored?: boolean;
}) {
  const translate = useTranslations('catalog');
  const errorMessage = useErrorMessage();
  const capitalNoun = capitalize(noun);
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  // Waits before the list is read again, so the counts change as the row goes.
  const { mutateAsync: write } = useMutation({
    mutationFn: async ({
      item,
      status,
    }: {
      item: Entry;
      status: Entry['status'];
    }) => {
      const result = await update(item, status);
      if (
        fadeRestored &&
        result.status === 'active' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        setLeaving((current) => new Set(current).add(result.id));
        await new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
      }
      return result;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
  const messages = useListMessage();
  const signInAction = useSignInAction();
  const inFlight = useRef(new Set<string>());
  // Restores and archives known not to have saved.
  const rejected = useRef(new Set<string>());
  const [unsettled, setUnsettled] = useState<
    ReadonlyMap<string, () => Promise<void>>
  >(new Map());
  const [confirming, setConfirming] = useState<Entry | null>(null);
  const [blocked, setBlocked] = useState<ReadonlySet<string>>(new Set());
  function block(id: string, value: boolean) {
    setBlocked((current) => {
      const next = new Set(current);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function saved(item: Entry, previous: Entry['status'], offerUndo: boolean) {
    block(item.id, false);
    setLeaving((current) => {
      const next = new Set(current);
      next.delete(item.id);
      return next;
    });
    setUnsettled((current) => {
      const next = new Map(current);
      next.delete(item.id);
      return next;
    });
    messages.show({
      title: translate(
        item.status === 'archived' ? 'itemArchived' : 'itemRestored',
        { noun: capitalNoun }
      ),
      type: 'success',
      action: offerUndo
        ? {
            label: translate('undo'),
            onClick: () => void save(item, previous, false),
          }
        : undefined,
    });
  }

  async function check(
    before: Entry,
    target: Entry['status'],
    offerUndo: boolean
  ) {
    const result = await settle({
      version: before.version,
      read: () => read(before.id),
      isDone: (latest) => latest.status === target,
    });
    if (result.outcome === 'saved') {
      // The list was last read before the change was confirmed.
      await queryClient.invalidateQueries({ queryKey });
      // settle read the item here, so `latest` is set.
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
        title: translate('changedElsewhere', { noun }),
        type: 'error',
      });
    } else if (isSessionEnded(result.error)) {
      messages.show({
        title: translate('notConfirmedSignIn'),
        type: 'error',
        action: signInAction,
      });
    } else {
      messages.show({
        title: translate('notConfirmed'),
        type: 'error',
        action: {
          label: translate('checkAgain'),
          onClick: () => void check(before, target, offerUndo),
        },
      });
    }
  }

  async function save(
    before: Entry,
    target: Entry['status'],
    offerUndo: boolean
  ) {
    if (inFlight.current.has(before.id)) return;
    inFlight.current.add(before.id);
    rejected.current.delete(before.id);
    block(before.id, true);
    messages.close();
    try {
      const result = await write({ item: before, status: target });
      saved(result, before.status, offerUndo);
    } catch (error) {
      if (isRefusal(error)) {
        rejected.current.add(before.id);
        block(before.id, false);
        messages.show({
          title: translate('couldNotChange', {
            noun,
            reason: errorMessage(error),
          }),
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
    changeStatus: (item: Entry) => {
      if (item.status === 'active' && confirmArchive) setConfirming(item);
      else
        void save(item, item.status === 'active' ? 'archived' : 'active', true);
    },
  };
}

export type CatalogStatusActions<Entry extends Item> = ReturnType<
  typeof useCatalogStatus<Entry>
>;
