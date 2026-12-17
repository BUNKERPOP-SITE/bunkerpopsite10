export const site = {
  name: 'BunkerPOP',
  description:
    'Camisetas com atitude. Explore o universo geek, militar e as estampas autorais da BunkerPOP.',
  url: process.env.SITE_URL || 'http://localhost:3000',
};
export const isLive = () => process.env.CATALOG_MODE === 'live';
export const canSyncListings = () =>
  isLive() || process.env.CATALOG_MODE === 'manual';
export const isIndexable = () =>
  isLive() &&
  process.env.SITE_INDEXABLE === 'true' &&
  process.env.VERCEL_ENV !== 'preview';
