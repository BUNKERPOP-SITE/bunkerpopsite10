import type { MetadataRoute } from 'next';
import { getCatalog } from '@/lib/catalog/service';
import { categories } from '@/lib/catalog/model';
import { site, isIndexable } from '@/lib/site';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexable()) return [];
  const catalog = await getCatalog();
  const routes = [
    '',
    '/catalogo',
    '/sobre',
    '/contato',
    '/perguntas-frequentes',
    '/privacidade',
    '/termos',
    '/cookies',
    ...categories.map((c) => `/camisetas/${c.slug}`),
  ];
  return [
    ...routes.map((path) => ({ url: `${site.url}${path}` })),
    ...catalog.products
      .filter((p) => !p.hidden && p.status === 'active')
      .map((p) => ({
        url: `${site.url}/produto/${p.slug}`,
        ...(catalog.syncedAt ? { lastModified: catalog.syncedAt } : {}),
      })),
  ];
}
