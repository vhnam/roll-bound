import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  useLabWorkspace,
  workspaceLabsQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import {
  DEFAULT_LAB_FILTERS,
  filterLabs,
  readLabFilters,
  writeLabFilters,
  type LabFilters,
  type ListedLab,
} from '#/features/labs/lib/lab-inventory';

import { catalogTabs } from '#/shared/lib/catalog/catalog-scope';

export function useLabList() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspace = useLabWorkspace();
  const { rules } = workspace;
  const query = useQuery(workspaceLabsQuery(workspace));
  const queryString = searchParams.toString();
  const filters = readLabFilters(new URLSearchParams(queryString));
  // Unstarred under Favorites only: kept in place until the list changes, so a second tap undoes it.
  const [kept, setKept] = useState({
    query: queryString,
    ids: new Set<string>(),
  });
  const keptIds = kept.query === queryString ? kept.ids : undefined;

  function apply(next: LabFilters) {
    const queryString = writeLabFilters(next);
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  const labs = query.data ?? [];
  return {
    query,
    labs,
    rows: filterLabs(labs, filters, rules, keptIds, locale),
    tabs: catalogTabs(
      rules,
      filters,
      (tabFilters) =>
        filterLabs(labs, tabFilters, rules, keptIds, locale).length
    ),
    selectTab: (tab: string) => apply(rules.tabs.pick(filters, tab)),
    /** The labs under the chosen tab, before search and filters. */
    sourceLabs: filterLabs(
      labs,
      {
        ...DEFAULT_LAB_FILTERS,
        source: filters.source,
        status: filters.status,
      },
      rules,
      undefined,
      locale
    ),
    /** Call before a star changes, so an unstarred row stays under Favorites only. */
    keepUnstarred: (lab: Pick<ListedLab, 'id' | 'favorite'>) => {
      if (!filters.favoritesOnly || !lab.favorite) return;
      setKept({
        query: queryString,
        ids: new Set(keptIds).add(lab.id),
      });
    },
    workspace,
    rules,
    filters,
    apply,
  };
}
