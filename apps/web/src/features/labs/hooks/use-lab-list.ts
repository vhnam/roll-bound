import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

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
} from '#/features/labs/lib/lab-inventory';

import { catalogTabs } from '#/shared/lib/catalog/catalog-scope';

export function useLabList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspace = useLabWorkspace();
  const { rules } = workspace;
  const query = useQuery(workspaceLabsQuery(workspace));
  const filters = readLabFilters(new URLSearchParams(searchParams.toString()));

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
    rows: filterLabs(labs, filters, rules),
    tabs: catalogTabs(
      rules,
      filters,
      (tabFilters) => filterLabs(labs, tabFilters, rules).length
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
      rules
    ),
    workspace,
    rules,
    filters,
    apply,
  };
}
