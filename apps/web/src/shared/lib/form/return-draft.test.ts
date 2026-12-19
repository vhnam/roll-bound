import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  saveReturnDraft,
  takeReturnDraft,
} from '#/shared/lib/form/return-draft';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});

describe('return draft', () => {
  const form = '/film/rolls/one';

  it('gives the draft back once to the account that saved it', () => {
    saveReturnDraft('ann', form, { iso: '800' });
    expect(takeReturnDraft('ann', form)).toEqual({ iso: '800' });
    expect(takeReturnDraft('ann', form)).toBeNull();
  });

  it('hides it from another account and another form, and keeps it apart', () => {
    saveReturnDraft('ann', form, { iso: '800' });
    expect(takeReturnDraft('bob', form)).toBeNull();
    expect(takeReturnDraft('ann', '/film/rolls/two')).toBeNull();
    saveReturnDraft('bob', form, { iso: '100' });
    expect(takeReturnDraft('ann', form)).toEqual({ iso: '800' });
    expect(takeReturnDraft('bob', form)).toEqual({ iso: '100' });
  });

  it('ignores a draft with no owner', () => {
    sessionStorage.setItem(`film-roll-draft:${form}`, '{"iso":"800"}');
    sessionStorage.setItem(form, '{"iso":"800"}');
    expect(takeReturnDraft('ann', form)).toBeNull();
  });
});
