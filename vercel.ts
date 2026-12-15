const scheduleSync =
  process.env.VERCEL_ENV === 'production' &&
  process.env.CATALOG_MODE === 'live';

export const config = {
  framework: 'nextjs',
  crons: scheduleSync
    ? [{ path: '/api/cron/sync', schedule: '*/30 * * * *' }]
    : [],
};
