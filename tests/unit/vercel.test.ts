import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.each([
  ['production', undefined],
  ['production', 'demo'],
  ['production', 'manual'],
  ['preview', 'live'],
  ['development', 'live'],
  [undefined, 'live'],
])('não agenda sincronização em %s com catálogo %s', async (env, mode) => {
  vi.stubEnv('VERCEL_ENV', env);
  vi.stubEnv('CATALOG_MODE', mode);
  const { config } = await import('../../vercel');
  expect(config.crons).toEqual([]);
});

it('sincroniza o catálogo real de produção a cada 30 minutos', async () => {
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('CATALOG_MODE', 'live');
  const { config } = await import('../../vercel');
  expect(config.crons).toEqual([
    { path: '/api/cron/sync', schedule: '*/30 * * * *' },
  ]);
});
