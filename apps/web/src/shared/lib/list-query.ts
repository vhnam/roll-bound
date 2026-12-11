// The last query string of each list page, by its path, so a breadcrumb back to a list keeps its filters.
// shortcut: memory only, so after a reload on an item page the breadcrumb opens the plain list; use sessionStorage if that matters.
const lastQueries = new Map<string, string>();

/** Records the query string a list page shows now; "" for none. */
export function rememberListQuery(path: string, query: string) {
  if (query) lastQueries.set(path, query);
  else lastQueries.delete(path);
}

/** `path` with the query string its list page last had. Other paths come back unchanged. */
export function withListQuery(path: string) {
  const query = lastQueries.get(path);
  return query ? `${path}?${query}` : path;
}
