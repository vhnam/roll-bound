import { useRef, useState } from 'react';

import { type ApiError, isNotFound, isRefusal } from '#/shared/lib/api-client';

export type ActionResult<Item> =
  | {
      outcome: 'saved';
      /** The item as read again; not set when it was gone and that counts as saved. */
      latest?: Item;
    }
  | { outcome: 'changed'; latest: Item }
  /** `error` is why the item could not be read, if that is the reason. */
  | { outcome: 'unconfirmed'; error?: unknown }
  | { outcome: 'refused'; error: ApiError };

/**
 * Decides what happened to an action whose answer was lost, by reading the item again.
 * `version` is the version the action was sent against.
 */
export async function settle<Item extends { version: number }>({
  version,
  read,
  isDone,
  goneMeansSaved = false,
}: {
  version: number;
  read: () => Promise<Item>;
  isDone: (latest: Item) => boolean;
  /** A 404 on the re-read counts as saved: for deleting. */
  goneMeansSaved?: boolean;
}): Promise<Exclude<ActionResult<Item>, { outcome: 'refused' }>> {
  try {
    const latest = await read();
    // A later write can move the version past the next one, so any newer version counts.
    if (latest.version > version && isDone(latest))
      return { outcome: 'saved', latest };
    if (latest.version !== version) return { outcome: 'changed', latest };
  } catch (failure) {
    if (goneMeansSaved && isNotFound(failure)) return { outcome: 'saved' };
    return { outcome: 'unconfirmed', error: failure };
  }
  return { outcome: 'unconfirmed' };
}

/**
 * Sends one action on an item at `version` and tells the caller whether it was
 * saved, changed elsewhere, refused or unconfirmed. The caller words each outcome.
 */
export function useConfirmedAction<Item extends { version: number }>({
  version,
  read,
  goneMeansSaved,
}: {
  version: number;
  read: () => Promise<Item>;
  goneMeansSaved?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const isDone = useRef<(latest: Item) => boolean>(() => false);

  async function settleNow() {
    const result = await settle({
      version,
      read,
      isDone: isDone.current,
      goneMeansSaved,
    });
    setUncertain(result.outcome === 'unconfirmed');
    return result;
  }
  /** `done` says whether a re-read item shows the action was applied. */
  async function run(
    send: () => Promise<unknown>,
    done: (latest: Item) => boolean = () => false
  ): Promise<ActionResult<Item>> {
    isDone.current = done;
    setPending(true);
    try {
      await send();
      setUncertain(false);
      return { outcome: 'saved' };
    } catch (failure) {
      // After an unconfirmed try a refusal may only mean the first one landed.
      if (isRefusal(failure) && !uncertain)
        return { outcome: 'refused', error: failure };
      return await settleNow();
    } finally {
      setPending(false);
    }
  }
  async function check() {
    setPending(true);
    try {
      return await settleNow();
    } finally {
      setPending(false);
    }
  }
  return { pending, uncertain, run, check };
}
