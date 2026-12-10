import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { gearTitle } from '@/features/gear/common';
import { OWNERSHIP_LABELS } from '@/features/gear/common';
import {
  type Lens,
  lensQuery,
  useUpdateLensMutation,
} from '@/features/gear/lenses/queries';
import type { ListMessages } from '@/shared/hooks/use-list-message';
import { isNotFound, isRefusal } from '@/shared/lib/api-client';

type ChangedField = 'favorite' | 'ownership';
type Change<Field extends ChangedField> = { field: Field; value: Lens[Field] };

type RowActionsOptions = {
  messages: ListMessages;
  /** Moves focus once the list has rendered: an element ID, or null for none. */
  focusAfterRender: (elementId: string | null) => void;
  nameId: (id: string) => string;
  ownershipFilterId: string;
};

/** The star and the ownership action of a row, with Undo and recovery of lost responses. */
export function useLensRowActions({
  messages,
  focusAfterRender,
  nameId,
  ownershipFilterId,
}: RowActionsOptions) {
  const queryClient = useQueryClient();
  const { mutateAsync: update } = useUpdateLensMutation();
  const [pending, setPending] = useState<ReadonlyMap<string, ChangedField>>(
    new Map()
  );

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
    before: Lens,
    change: Change<Field>,
    onSaved: (saved: Lens) => void
  ) {
    const title = gearTitle(before);
    const checkAgain = {
      label: 'Check again',
      onClick: () => void settle(before, change, onSaved),
    };
    let latest: Lens;
    try {
      latest = await queryClient.fetchQuery(lensQuery(before.id));
    } catch (error) {
      if (isNotFound(error)) {
        messages.show({ title: `${title} was deleted on another device.` });
      } else {
        messages.show({
          title: `Couldn't confirm the change to ${title}. Check your connection.`,
          type: 'error',
          action: checkAgain,
        });
      }
      return;
    }

    if (latest[change.field] === change.value) {
      onSaved(latest);
    } else if (latest.version > before.version) {
      messages.show({
        title: `${title} was changed on another device. Choose the action again.`,
        type: 'error',
      });
    } else {
      messages.show({
        title: `Couldn't confirm the change to ${title}. It may still take effect.`,
        type: 'error',
        action: checkAgain,
      });
    }
  }

  async function save<Field extends ChangedField>(
    lens: Lens,
    change: Change<Field>,
    onSaved: (saved: Lens) => void
  ) {
    setRowPending(lens.id, change.field);
    try {
      const saved = await update({ ...lens, [change.field]: change.value });
      onSaved(saved);
    } catch (error) {
      if (isRefusal(error)) {
        messages.show({
          title: `Couldn't change ${gearTitle(lens)}. ${error.message}`,
          type: 'error',
        });
      } else {
        await settle(lens, change, onSaved);
      }
    } finally {
      setRowPending(lens.id, null);
    }
  }

  function toggleFavorite(lens: Lens) {
    messages.close();
    void save(
      lens,
      { field: 'favorite', value: !lens.favorite },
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
  function changeOwnership(lens: Lens, nextFocusId: string | null) {
    messages.close();
    const target = lens.ownership === 'owned' ? 'previouslyOwned' : 'owned';
    void save(lens, { field: 'ownership', value: target }, (saved) => {
      focusAfterRender(nextFocusId ? nameId(nextFocusId) : ownershipFilterId);
      messages.show({
        title: `${gearTitle(saved)} moved to ${OWNERSHIP_LABELS[target]}.`,
        type: 'success',
        action: { label: 'Undo', onClick: () => undo(saved) },
      });
    });
  }

  // A new save based on the saved lens; the row comes back and its name takes focus.
  function undo(lens: Lens) {
    messages.close();
    const target = lens.ownership === 'owned' ? 'previouslyOwned' : 'owned';
    void save(lens, { field: 'ownership', value: target }, (saved) =>
      focusAfterRender(nameId(saved.id))
    );
  }

  return { pending, toggleFavorite, changeOwnership };
}
