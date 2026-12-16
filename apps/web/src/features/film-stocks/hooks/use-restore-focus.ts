import { useEffect, useRef } from 'react';

import {
  filmStockTabId,
  restoreButtonId,
} from '#/features/film-stocks/constants/film-stocks.constants';
import type { FilmStockStatusActions } from '#/features/film-stocks/hooks/use-film-stock-status';
import type { FilmStock } from '#/features/film-stocks/queries';

/**
 * Moves focus on when a row restored under Archived leaves the list. Returns the
 * actions to give the rows.
 */
export function useRestoreFocus({
  enabled,
  stocks,
  rows,
  actions,
}: {
  enabled: boolean;
  stocks: FilmStock[];
  rows: FilmStock[];
  actions: FilmStockStatusActions;
}): FilmStockStatusActions {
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
        stocks.find((stock) => stock.id === id)?.status !== 'active'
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
        .getElementById(
          next ? restoreButtonId(next.id) : filmStockTabId('archived')
        )
        ?.focus();
    }
  });

  return {
    ...actions,
    changeStatus: (stock) => {
      if (enabled) restoring.current.add(stock.id);
      actions.changeStatus(stock);
    },
  };
}
