import { useEffect, useRef } from 'react';

import type { CatalogStatusActions } from '#/shared/hooks/use-catalog-status';
import type { CatalogItem } from '#/shared/lib/catalog/catalog-scope';

type Entry = { id: string; version: number; status: CatalogItem['status'] };

/**
 * Moves focus on when a row restored under Archived leaves the list: to the next
 * row's Restore button, or else to the Archived tab. Returns the actions to give
 * the rows.
 */
export function useRestoreFocus<Item extends Entry>({
  enabled,
  items,
  rows,
  actions,
  tabId,
  restoreButtonId,
}: {
  enabled: boolean;
  items: Item[];
  rows: Item[];
  actions: CatalogStatusActions<Item>;
  tabId: (tab: string) => string;
  restoreButtonId: (id: string) => string;
}): CatalogStatusActions<Item> {
  const restoring = useRef(new Set<string>());
  const previousRows = useRef(rows);

  // Runs after every render: the target is chosen from the rows as they were
  // just before this one left, so other restores cannot make it stale.
  useEffect(() => {
    const before = previousRows.current;
    previousRows.current = rows;
    if (!enabled) restoring.current.clear();
    for (const id of restoring.current) {
      // Nothing to move on from: the row may still leave later, restored elsewhere.
      if (actions.isRejected(id)) restoring.current.delete(id);
      if (
        !restoring.current.has(id) ||
        items.find((item) => item.id === id)?.status !== 'active'
      )
        continue;
      restoring.current.delete(id);
      const index = before.findIndex((row) => row.id === id);
      if (index < 0) continue;
      const next = [
        ...before.slice(index + 1),
        ...before.slice(0, index).reverse(),
      ].find(
        // A pending row's button is disabled and cannot take focus.
        ({ id: otherId }) =>
          !actions.isPending(otherId) && rows.some((row) => row.id === otherId)
      );
      document
        .getElementById(next ? restoreButtonId(next.id) : tabId('archived'))
        ?.focus();
    }
  });

  return {
    ...actions,
    changeStatus: (item) => {
      if (enabled) restoring.current.add(item.id);
      actions.changeStatus(item);
    },
  };
}
