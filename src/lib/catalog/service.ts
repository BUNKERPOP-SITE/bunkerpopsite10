import 'server-only';
import { cache } from 'react';
import { demoProducts } from './demo';
import type { Catalog } from './model';
import { isLive } from '../site';
import { catalogRepository } from '../db/catalog.repository';

export const getCatalog = cache(async (): Promise<Catalog> => {
  if (!isLive())
    return {
      products: demoProducts,
      mode: 'demo',
      syncedAt: null,
      stale: false,
      unavailable: false,
    };
  try {
    const snapshot = await catalogRepository.read();
    return {
      ...snapshot,
      mode: 'live',
      stale:
        !snapshot.syncedAt ||
        Date.now() - Date.parse(snapshot.syncedAt) > 2 * 60 * 60 * 1000,
      unavailable: !snapshot.syncedAt,
    };
  } catch {
    console.error('catalog_read_failed');
    return {
      products: [],
      mode: 'live',
      syncedAt: null,
      stale: true,
      unavailable: true,
    };
  }
});
