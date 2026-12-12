import { describe, expect, it } from 'vitest';

import { paginate, readPaging, writePaging } from '#/shared/lib/list/paging';

const rowsOf = (count: number) =>
  Array.from({ length: count }, (_, row) => row);
const read = (query: string) => readPaging(new URLSearchParams(query));

describe('paginate', () => {
  it('cuts the rows into pages of the chosen size', () => {
    const first = paginate(rowsOf(45), { page: 1, pageSize: 20 });
    expect(first.pageRows).toHaveLength(20);
    expect(first.pageCount).toBe(3);
    expect(paginate(rowsOf(45), { page: 3, pageSize: 20 }).pageRows).toEqual([
      40, 41, 42, 43, 44,
    ]);
    expect(paginate(rowsOf(45), { page: 1, pageSize: 10 }).pageCount).toBe(5);
    expect(paginate(rowsOf(45), { page: 1, pageSize: 50 }).pageCount).toBe(1);
  });

  it('has one empty page for no rows, and holds a page that rows have left', () => {
    expect(paginate(rowsOf(0), { page: 1, pageSize: 20 })).toMatchObject({
      page: 1,
      pageCount: 1,
      pageRows: [],
    });
    expect(paginate(rowsOf(25), { page: 9, pageSize: 20 }).page).toBe(2);
  });
});

describe('paging in the query string', () => {
  it('writes nothing for the defaults, and reads back what it writes', () => {
    const none = new URLSearchParams();
    writePaging(none, { page: 1, pageSize: 10 });
    expect(none.toString()).toBe('');

    const params = new URLSearchParams();
    writePaging(params, { page: 3, pageSize: 20 });
    expect(params.toString()).toBe('page=3&size=20');
    expect(read(params.toString())).toEqual({ page: 3, pageSize: 20 });
  });

  it('falls back to the defaults for unknown values', () => {
    expect(read('page=0&size=7')).toEqual({ page: 1, pageSize: 10 });
    expect(read('page=abc&size=')).toEqual({ page: 1, pageSize: 10 });
    expect(read('page=2.5')).toEqual({ page: 1, pageSize: 10 });
  });
});
