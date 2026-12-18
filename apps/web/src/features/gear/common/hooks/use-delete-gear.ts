import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';

import type { GearNoun } from '#/features/gear/common/constants/gear.constants';
import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

import {
  ApiError,
  isNotFound,
  isRefusal,
  isSessionEnded,
} from '#/shared/lib/api-client';

import type { GearWrites } from './gear-writes';

// deleting: the request and the automatic check after it; the dialog can't close.
// checking: Check again; the dialog can close.
export type DeletePhase = 'confirm' | 'deleting' | 'checking' | 'notConfirmed';

type DeleteOptions<Item> = {
  writes: GearWrites<Item>;
  noun: GearNoun['one'];
  onDeleted: (item: Item) => void;
  /** The item was read: the list must follow. */
  onRead?: () => void;
  /** A row's Check again found the session ended. */
  onSessionEnded?: (item: Item) => void;
};

/** The delete dialog of a camera or lens (spec: Deleting gear). */
export function useDeleteGear<Item extends GearItem>({
  writes,
  noun,
  onDeleted,
  onRead,
  onSessionEnded,
}: DeleteOptions<Item>) {
  const translate = useTranslations('gear.deleteFlow');
  // Kept after closing, so the dialog keeps its text while it animates out.
  const [target, setTarget] = useState<Item | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<DeletePhase>('confirm');
  const [isBlocked, setIsBlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  // Closed without an answer: the rows keep Check again.
  const [unsettled, setUnsettled] = useState<
    ReadonlyMap<string, { item: Item; isBlocked: boolean }>
  >(new Map());
  const [isUnreadable, setIsUnreadable] = useState(false);

  function keep(item: Item, value: { isBlocked: boolean } | null) {
    setUnsettled((current) => {
      const next = new Map(current);
      if (value) next.set(item.id, { item, ...value });
      else next.delete(item.id);
      return next;
    });
  }

  async function checkRow(item: Item) {
    try {
      const latest = await writes.fetchLatest(item.id);
      keep(item, latest.version === item.version ? { isBlocked: false } : null);
      onRead?.();
    } catch (error) {
      if (isNotFound(error)) {
        keep(item, null);
        onDeleted(item);
      } else {
        keep(item, { isBlocked: true });
        if (isSessionEnded(error)) onSessionEnded?.(item);
      }
    }
  }

  /** A newer version of the row has settled it. */
  function rowNote(item: Item) {
    const left = unsettled.get(item.id);
    if (!left || left.item.version !== item.version) return undefined;
    return {
      text: translate('notConfirmed'),
      isBlocked: left.isBlocked,
      checkAgain: () => void checkRow(left.item),
    };
  }

  const wasUnconfirmed = (id: string) => unsettled.has(id);

  function open(item: Item) {
    setTarget(item);
    setIsOpen(true);
    setPhase('confirm');
    setIsBlocked(!item.canDelete);
    setNotice(null);
    setNeedsSignIn(false);
  }

  function close() {
    if (phase === 'deleting') return;
    if (target && (phase === 'notConfirmed' || phase === 'checking')) {
      keep(target, { isBlocked: isUnreadable });
    }
    setIsOpen(false);
  }

  function finish(item: Item) {
    keep(item, null);
    setIsOpen(false);
    onDeleted(item);
  }

  // Reads the item: gone is deleted, a newer version is a change on another
  // device, the same version proves nothing.
  async function check(item: Item) {
    try {
      const latest = await writes.fetchLatest(item.id);
      setIsUnreadable(false);
      setNeedsSignIn(false);
      onRead?.();
      if (latest.version === item.version) {
        setPhase('notConfirmed');
        setNotice(translate('unconfirmed', { title: gearTitle(item) }));
      } else {
        setTarget(latest);
        setIsBlocked(!latest.canDelete);
        setPhase('confirm');
        setNotice(translate('changedElsewhere', { type: noun }));
      }
    } catch (error) {
      if (isNotFound(error)) {
        finish(item);
        return;
      }
      setIsUnreadable(true);
      setPhase('notConfirmed');
      setNeedsSignIn(isSessionEnded(error));
      const unconfirmed = translate('unconfirmed', { title: gearTitle(item) });
      setNotice(
        isSessionEnded(error)
          ? `${unconfirmed} ${translate('sessionEndedCheck')}`
          : unconfirmed
      );
    }
  }

  async function confirm() {
    if (!target || !isOpen || phase === 'deleting') return;
    const item = target;
    setPhase('deleting');
    setNotice(null);
    setNeedsSignIn(false);
    try {
      await writes.remove(item);
      finish(item);
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.code === ERROR_CODES.GEAR_HAS_HISTORY ||
          error.code === ERROR_CODES.CAMERA_LOADED)
      ) {
        setTarget({
          ...item,
          deleteBlockedBy:
            error.code === ERROR_CODES.CAMERA_LOADED
              ? 'filmLoaded'
              : 'rollHistory',
        });
        setIsBlocked(true);
        setPhase('confirm');
      } else if (
        isRefusal(error) &&
        // A refused retry settles only itself: check, as an earlier one can still apply.
        unsettled.get(item.id)?.item.version !== item.version
      ) {
        setNeedsSignIn(isSessionEnded(error));
        setNotice(
          translate('refused', {
            title: gearTitle(item),
            next: isSessionEnded(error)
              ? translate('sessionEndedTry')
              : translate('tryAgain'),
          })
        );
        setPhase('confirm');
      } else {
        await check(item);
      }
    }
  }

  async function checkAgain() {
    if (!target) return;
    setPhase('checking');
    await check(target);
  }

  return {
    target,
    isOpen,
    phase,
    isBlocked,
    notice,
    needsSignIn,
    open,
    close,
    confirm,
    checkAgain,
    rowNote,
    wasUnconfirmed,
  };
}

export type GearDeletion<Item extends GearItem> = ReturnType<
  typeof useDeleteGear<Item>
>;
