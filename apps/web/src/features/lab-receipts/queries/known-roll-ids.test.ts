import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { readKnownRollIds } from '#/features/lab-receipts/queries/known-roll-ids';

import { apiRequest } from '#/shared/lib/api-client';
import { rollsQuery } from '#/shared/lib/rolls-query';

vi.mock('#/shared/lib/api-client', () => ({ apiRequest: vi.fn() }));

const stale = () => {
  const client = new QueryClient();
  client.setQueryData(rollsQuery.queryKey, [{ id: 'old' }]);
  return client;
};

describe('readKnownRollIds', () => {
  it('keeps a roll that the cached list does not have yet', async () => {
    vi.mocked(apiRequest).mockResolvedValue([{ id: 'old' }, { id: 'new' }]);
    const known = await readKnownRollIds(stale(), ['old', 'new', 'deleted']);
    expect([...known!]).toEqual(['old', 'new']);
  });

  it('keeps every roll when the fresh read fails', async () => {
    vi.mocked(apiRequest).mockRejectedValue(new Error('offline'));
    expect(await readKnownRollIds(stale(), ['new'])).toBeUndefined();
  });
});
