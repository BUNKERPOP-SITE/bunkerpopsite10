import 'server-only';
import { cache } from 'react';
import { demoProducts } from './demo';
import { isManual, toManualProduct } from './manual';
import { safePermalink, type Catalog } from './model';
import { isLive } from '../site';
import { catalogRepository } from '../db/catalog.repository';
import { productRepository } from '../db/product.repository';

export async function getListingOptions() {
  try {
    const snapshot = await catalogRepository.read();
    return snapshot.products.flatMap((item) => {
      const url = safePermalink(item.permalink);
      if (item.source !== 'mercadolivre' || item.status !== 'active' || !url)
        return [];
      return [
        {
          id: item.id,
          name: item.name,
          url,
          price: item.price,
          available: item.available,
        },
      ];
    });
  } catch {
    console.error('listing_options_read_failed');
    return null;
  }
}

export const getCatalog = cache(async (): Promise<Catalog> => {
  if (isManual()) {
    try {
      const records = await productRepository.list();
      return {
        products: records.filter((r) => !r.hidden).map(toManualProduct),
        mode: 'manual',
        syncedAt: null,
        stale: false,
        unavailable: false,
      };
    } catch {
      // Sem fallback: a coleção manual nunca é trocada pela demonstração.
      console.error('manual_catalog_read_failed');
      return {
        products: [],
        mode: 'manual',
        syncedAt: null,
        stale: false,
        unavailable: true,
      };
    }
  }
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
