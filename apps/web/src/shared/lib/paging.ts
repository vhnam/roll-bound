export const PAGE_SIZES = [10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

/** Where a list is: its page (from 1) and how many rows a page holds. */
export type PagingView = { page: number; pageSize: number };

export const DEFAULT_PAGING: PagingView = {
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
};

/** Reads `page` and `size` from a query string. A missing or unknown value is the default. */
export function readPaging(params: URLSearchParams): PagingView {
  const page = Number(params.get('page'));
  const pageSize = Number(params.get('size'));
  return {
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: PAGE_SIZES.find((size) => size === pageSize) ?? DEFAULT_PAGE_SIZE,
  };
}

/** Writes `page` and `size` into `params`, leaving out the defaults. */
export function writePaging(params: URLSearchParams, view: PagingView) {
  if (view.page > 1) params.set('page', String(view.page));
  if (view.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set('size', String(view.pageSize));
  }
}

/** The rows of a page, with the page held inside 1 to the last page. */
export function paginate<Row>(rows: Row[], { page, pageSize }: PagingView) {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(page, 1), pageCount);
  const start = (current - 1) * pageSize;
  return {
    page: current,
    pageSize,
    pageCount,
    total: rows.length,
    pageRows: rows.slice(start, start + pageSize),
  };
}

/** What a list gives its pagination bar. */
export type Paging = ReturnType<typeof paginate> & {
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
};
