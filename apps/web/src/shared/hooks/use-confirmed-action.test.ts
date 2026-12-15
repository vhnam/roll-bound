import { describe, expect, it } from 'vitest';

import { ApiError } from '#/shared/lib/api-client';

import { settle } from './use-confirmed-action';

const roll = (version: number, done = false) => ({ version, done });
const base = { version: 3, isDone: (item: { done: boolean }) => item.done };

describe('settle', () => {
  it('saved when the next version shows the action', async () => {
    const result = await settle({ ...base, read: async () => roll(4, true) });
    expect(result).toEqual({ outcome: 'saved', latest: roll(4, true) });
  });

  it('saved when a later write moved the version further', async () => {
    const result = await settle({ ...base, read: async () => roll(6, true) });
    expect(result).toEqual({ outcome: 'saved', latest: roll(6, true) });
  });

  it('changed when a later version lacks the action', async () => {
    const result = await settle({ ...base, read: async () => roll(6) });
    expect(result).toEqual({ outcome: 'changed', latest: roll(6) });
  });

  it('changed when the version moved without the action', async () => {
    const result = await settle({ ...base, read: async () => roll(4) });
    expect(result).toEqual({ outcome: 'changed', latest: roll(4) });
  });

  it('unconfirmed when the version is the same', async () => {
    const result = await settle({ ...base, read: async () => roll(3) });
    expect(result).toEqual({ outcome: 'unconfirmed' });
  });

  it('unconfirmed, with the error, when the read fails', async () => {
    const error = new Error('offline');
    const result = await settle({
      ...base,
      read: async () => {
        throw error;
      },
    });
    expect(result).toEqual({ outcome: 'unconfirmed', error });
  });

  it('a 404 is saved only for a delete', async () => {
    const read = async (): Promise<ReturnType<typeof roll>> => {
      throw new ApiError(404, 'NOT_FOUND', 'Gone.');
    };
    expect(await settle({ ...base, read })).toMatchObject({
      outcome: 'unconfirmed',
    });
    expect(await settle({ ...base, read, goneMeansSaved: true })).toEqual({
      outcome: 'saved',
    });
  });
});
