import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LIST_VIEW,
  type ListView,
  readListView,
  writeListView,
} from './list-view';

const OPTIONS = {
  filterParams: ['format', 'mount'],
  sortableIds: new Set(['camera']),
};
const read = (query: string) =>
  readListView(new URLSearchParams(query), OPTIONS);

describe('list view in the query string', () => {
  it('writes nothing for the default view', () => {
    expect(writeListView(DEFAULT_LIST_VIEW)).toBe('');
    expect(read('')).toEqual(DEFAULT_LIST_VIEW);
  });

  it('reads back what it writes', () => {
    const view: ListView = {
      search: 'S2 & co',
      ownership: 'previouslyOwned',
      filterValues: { format: '120', mount: 'leica-m' },
      favoritesOnly: true,
      sorting: [{ id: 'camera', desc: true }],
      page: 3,
      pageSize: 20,
    };
    const query = writeListView(view);
    expect(query).toBe(
      'q=S2+%26+co&ownership=previouslyOwned&format=120&mount=leica-m&favorites=1&sort=camera&dir=desc&page=3&size=20'
    );
    expect(read(query)).toEqual(view);
  });

  it('starts at All, and keeps Owned in the query string', () => {
    expect(DEFAULT_LIST_VIEW.ownership).toBe('all');
    const query = writeListView({ ...DEFAULT_LIST_VIEW, ownership: 'owned' });
    expect(query).toBe('ownership=owned');
    expect(read(query).ownership).toBe('owned');
  });

  it('falls back to the default for unknown or empty values', () => {
    expect(read('ownership=sold&sort=price&favorites=yes&format=')).toEqual(
      DEFAULT_LIST_VIEW
    );
  });
});
