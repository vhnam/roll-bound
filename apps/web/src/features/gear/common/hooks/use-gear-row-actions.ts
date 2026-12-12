import { useState } from 'react';

import type { RowNoteValue } from '#/features/gear/common/components/row-note';
import { openSignIn } from '#/features/gear/common/components/sign-in-link';
import { OWNERSHIP_LABELS } from '#/features/gear/common/constants/gear.constants';
import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

import type { ListMessages } from '#/shared/hooks/use-list-message';
import { isNotFound, isRefusal, isSessionEnded } from '#/shared/lib/api-client';

import type { GearWrites } from './gear-writes';

type ChangedField = 'favorite' | 'ownership';
type Change<Field extends ChangedField> = {
  field: Field;
  value: GearItem[Field];
};

type RowActionsOptions<Item> = {
  writes: GearWrites<Item>;
  messages: ListMessages;
  /** Moves focus once the list has rendered: an element ID, or null for none. */
  focusAfterRender: (elementId: string | null) => void;
  nameId: (id: string) => string;
  ownershipFilterId: string;
  /** The item was read: the list must follow. */
  onRead?: () => void;
  wasDeleteUnconfirmed?: (id: string) => boolean;
};

const signIn = { label: 'Sign in', onClick: openSignIn };

/** The star and the ownership action of a row, with Undo and recovery of lost responses. */
export function useGearRowActions<Item extends GearItem>({
  writes,
  messages,
  focusAfterRender,
  nameId,
  ownershipFilterId,
  onRead,
  wasDeleteUnconfirmed,
}: RowActionsOptions<Item>) {
  const [pending, setPending] = useState<ReadonlyMap<string, ChangedField>>(
    new Map()
  );

  // Still unanswered: Check again stays in the row until settled.
  const [unsettled, setUnsettled] = useState<
    ReadonlyMap<string, RowNoteValue & { version: number }>
  >(new Map());
  const setNote = (
    id: string,
    note: (RowNoteValue & { version: number }) | null
  ) =>
    setUnsettled((current) => {
      const next = new Map(current);
      if (note) next.set(id, note);
      else next.delete(id);
      return next;
    });

  const setRowPending = (id: string, field: ChangedField | null) =>
    setPending((current) => {
      const next = new Map(current);
      if (field) next.set(id, field);
      else next.delete(id);
      return next;
    });

  // After a lost response or a stale refusal: read the item and compare only the
  // changed value, because another device may have changed other fields. Never
  // sends the action again.
  async function settle<Field extends ChangedField>(
    before: Item,
    change: Change<Field>,
    onSaved: (saved: Item) => void
  ) {
    const title = gearTitle(before);
    const checkAgain = {
      label: 'Check again',
      onClick: () => void settle(before, change, onSaved),
    };
    const keep = (isBlocked: boolean) =>
      setNote(before.id, {
        text: 'Change not confirmed',
        isBlocked,
        version: before.version,
        checkAgain: () => void settle(before, change, onSaved),
      });
    let latest: Item;
    try {
      latest = await writes.fetchLatest(before.id);
    } catch (error) {
      if (isNotFound(error)) {
        setNote(before.id, null);
        onRead?.();
        const suffix = wasDeleteUnconfirmed?.(before.id)
          ? ''
          : ' on another device';
        messages.show({ title: `${title} was deleted${suffix}.` });
      } else {
        keep(true);
        // Check again stays in the row.
        const isEnded = isSessionEnded(error);
        const next = isEnded
          ? 'Your session ended. Sign in, then check again.'
          : 'Check your connection.';
        messages.show({
          title: `Couldn't confirm the change to ${title}. ${next}`,
          type: 'error',
          action: isEnded ? signIn : checkAgain,
        });
      }
      return;
    }
    onRead?.();

    if (latest[change.field] === change.value) {
      setNote(before.id, null);
      onSaved(latest);
    } else if (latest.version > before.version) {
      setNote(before.id, null);
      messages.show({
        title: `${title} was changed on another device. Choose the action again.`,
        type: 'error',
      });
    } else {
      keep(false);
      messages.show({
        title: `Couldn't confirm the change to ${title}. It may still take effect.`,
        type: 'error',
        action: checkAgain,
      });
    }
  }

  async function save<Field extends ChangedField>(
    item: Item,
    change: Change<Field>,
    onSaved: (saved: Item) => void
  ) {
    setRowPending(item.id, change.field);
    try {
      const saved = await writes.update({
        ...item,
        [change.field]: change.value,
      });
      setNote(item.id, null);
      onSaved(saved);
    } catch (error) {
      // A refused retry settles only itself: an earlier change can still apply.
      if (
        isRefusal(error) &&
        unsettled.get(item.id)?.version !== item.version
      ) {
        setNote(item.id, null);
        const isEnded = isSessionEnded(error);
        const reason = isEnded
          ? 'Your session ended. Sign in, then try again.'
          : error.message;
        messages.show({
          title: `Couldn't change ${gearTitle(item)}. ${reason}`,
          type: 'error',
          action: isEnded ? signIn : undefined,
        });
      } else {
        await settle(item, change, onSaved);
      }
    } finally {
      setRowPending(item.id, null);
    }
  }

  function toggleFavorite(item: Item) {
    messages.close();
    void save(
      item,
      { field: 'favorite', value: !item.favorite },
      // No Undo: the star undoes it, and the message closes on its own.
      (saved) =>
        messages.show({
          title: saved.favorite
            ? `${gearTitle(saved)} added to favorites.`
            : `${gearTitle(saved)} removed from favorites.`,
          type: 'success',
        })
    );
  }

  /** Mark as no longer owned, or Restore. `nextFocusId` is the row to focus once this one leaves. */
  function changeOwnership(item: Item, nextFocusId: string | null) {
    messages.close();
    const target = item.ownership === 'owned' ? 'previouslyOwned' : 'owned';
    void save(item, { field: 'ownership', value: target }, (saved) => {
      focusAfterRender(nextFocusId ? nameId(nextFocusId) : ownershipFilterId);
      messages.show({
        title: `${gearTitle(saved)} moved to ${OWNERSHIP_LABELS[target]}.`,
        type: 'success',
        action: { label: 'Undo', onClick: () => undo(saved) },
      });
    });
  }

  // A new save based on the saved item; the row comes back and its name takes focus.
  function undo(item: Item) {
    messages.close();
    const target = item.ownership === 'owned' ? 'previouslyOwned' : 'owned';
    void save(item, { field: 'ownership', value: target }, (saved) =>
      focusAfterRender(nameId(saved.id))
    );
  }

  /** A newer version of the row has settled it. */
  const rowNote = (item: Item) => {
    const note = unsettled.get(item.id);
    return note?.version === item.version ? note : undefined;
  };

  return { pending, rowNote, toggleFavorite, changeOwnership };
}
