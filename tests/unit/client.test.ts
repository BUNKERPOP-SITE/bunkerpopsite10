import { afterEach, describe, it, expect, vi } from 'vitest';
import { exchangeToken, readResource } from '@/lib/mercadolivre/client';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
describe('Mercado Livre transport', () => {
  it('never retries a single-use token exchange after a network failure', async () => {
    vi.stubEnv('ML_CLIENT_ID', 'test-id');
    vi.stubEnv('ML_CLIENT_SECRET', 'test-secret');
    vi.stubEnv('ML_REDIRECT_URI', 'https://example.test/callback');
    const fetcher = vi.fn().mockRejectedValue(new Error('network'));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      exchangeToken({ grant_type: 'refresh_token', refresh_token: 'test' }),
    ).rejects.toThrow('token_exchange_uncertain');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('does not retry authorization failures', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response('', { status: 401 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      readResource('/items/MLB123', 'test', Date.now() + 60000),
    ).rejects.toThrow('authorization_required');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it.each([
    ['/items/MLB123/description', 404, 'description_missing'],
    ['/items/MLB123/description', 400, 'description_request_failed'],
    ['/items/bulk?ids=MLB123', 404, 'batch_request_failed'],
    ['/users/10/items/search?status=active', 400, 'search_request_failed'],
  ] as const)(
    'identifica a consulta que falhou em %s',
    async (path, status, code) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response('', { status })),
      );
      await expect(
        readResource(path, 'test', Date.now() + 60000),
      ).rejects.toThrow(code);
    },
  );
  it('bounds retries on rate limits', async () => {
    vi.useFakeTimers();
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response('', { status: 429 }));
    vi.stubGlobal('fetch', fetcher);
    const promise = expect(
      readResource('/items/MLB123', 'test', Date.now() + 60000),
    ).rejects.toThrow('api_rate_limited');
    await vi.runAllTimersAsync();
    await promise;
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it('stops at the time budget before making a request', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(
      readResource('/items/MLB123', 'test', Date.now()),
    ).rejects.toThrow('sync_budget_exceeded');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
