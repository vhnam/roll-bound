import type { CatalogFilters } from '#/shared/lib/catalog/catalog-scope';

export type SortDirection = 'asc' | 'desc';

/** The Source and Status tabs and the sort direction, from a catalog list's query string. */
export function readCatalogQuery(
  params: URLSearchParams
): CatalogFilters & { direction: SortDirection } {
  const source = params.get('source');
  const status = params.get('status');
  return {
    source:
      source === 'catalog' || source === 'mine' || source === 'archived'
        ? source
        : 'all',
    status: status === 'active' || status === 'archived' ? status : 'all',
    direction: params.get('direction') === 'desc' ? 'desc' : 'asc',
  };
}

/**
 * Writes a catalog list's query string: the tabs, then `write` adds the list's
 * own filters, then the sort direction. Defaults are left out.
 */
export function writeCatalogQuery(
  filters: CatalogFilters & { direction: SortDirection },
  write: (params: URLSearchParams) => void
) {
  const params = new URLSearchParams();
  if (filters.status !== 'all') params.set('status', filters.status);
  if (filters.source !== 'all') params.set('source', filters.source);
  write(params);
  if (filters.direction !== 'asc') params.set('direction', filters.direction);
  return params.toString();
}

/** Search text as compared: trimmed, lower case, single spaces. */
export const normalizeSearch = (value: string) =>
  value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');

/** Orders text ignoring case and accents. */
export const compareText = (left: string, right: string) =>
  left.localeCompare(right, undefined, { sensitivity: 'base' });
