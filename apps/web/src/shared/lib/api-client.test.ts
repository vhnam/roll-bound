import axios, { AxiosError, type AxiosAdapter } from 'axios';
import { beforeEach, describe, expect, it } from 'vitest';

let answer: AxiosAdapter;
// The instance in api-client copies the defaults when it is created, so set the
// adapter before the module loads.
axios.defaults.adapter = (config) => answer(config);
const { apiRequest, ApiError, LostResponseError, onAdminRefused } =
  await import('./api-client');

const reply =
  (status: number, data: unknown): AxiosAdapter =>
  async (config) => {
    const response = { status, data, statusText: '', headers: {}, config };
    if (status < 300) return response;
    throw new AxiosError('failed', undefined, config, null, response);
  };

describe('apiRequest', () => {
  beforeEach(() => {
    answer = reply(200, { id: 'lens' });
  });

  it('returns the body of a success', async () => {
    await expect(apiRequest('/api/gear/lenses')).resolves.toEqual({
      id: 'lens',
    });
  });

  it('treats a contract error as a refusal, with its fields', async () => {
    answer = reply(400, {
      code: 'INVALID_INPUT',
      message: 'Check the fields.',
      fields: { brand: 'Required' },
    });
    const error = await apiRequest('/x').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'INVALID_INPUT',
      fields: { brand: 'Required' },
    });
  });

  it('treats a 503, a proxy page and no answer as a lost response', async () => {
    for (const adapter of [
      reply(503, { code: 'GEAR_UNAVAILABLE', message: 'Down' }),
      reply(502, '<html>Bad gateway</html>'),
      reply(404, '<html>Not found</html>'),
      async () => {
        throw new AxiosError('timeout', 'ECONNABORTED');
      },
    ]) {
      answer = adapter;
      await expect(apiRequest('/x')).rejects.toBeInstanceOf(LostResponseError);
    }
  });

  it('reports a refused admin role for admin requests only', async () => {
    let refusals = 0;
    const stop = onAdminRefused(() => (refusals += 1));
    answer = reply(403, { code: 'FORBIDDEN', message: 'No' });
    await expect(apiRequest('/api/gear/lenses')).rejects.toBeInstanceOf(
      ApiError
    );
    expect(refusals).toBe(0);
    await expect(apiRequest('/api/admin/mounts')).rejects.toBeInstanceOf(
      ApiError
    );
    expect(refusals).toBe(1);
    stop();
  });

  it('passes a cancellation through', async () => {
    const controller = new AbortController();
    controller.abort();
    answer = reply(200, {});
    await expect(
      apiRequest('/x', { signal: controller.signal })
    ).rejects.toSatisfy(axios.isCancel);
  });
});
