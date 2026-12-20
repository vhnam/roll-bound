import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  returnUrl,
  saveReturnDraft,
  takeReturnDraft,
} from '#/shared/lib/form/return-draft';

const replaceState = vi.fn();

beforeEach(() => {
  replaceState.mockClear();
  vi.stubGlobal('window', {
    location: {
      href: 'http://web/film/rolls/new?filmStockId=old&returnToRoll=%2Fa',
    },
    history: { replaceState },
  });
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

  it('turns the history entry into the return URL, without earlier choices', () => {
    saveReturnDraft('ann', form, {});
    expect(String(replaceState.mock.calls[0]![2])).toBe(
      'http://web/film/rolls/new?returnToRoll=%2Fa&resumeRoll=1'
    );
    expect(returnUrl(form, { labId: 'x' })).toBe(
      '/film/rolls/one?resumeRoll=1&labId=x'
    );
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
