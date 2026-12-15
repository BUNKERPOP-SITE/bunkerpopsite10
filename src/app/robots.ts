import type { MetadataRoute } from 'next';
import { site, isIndexable } from '@/lib/site';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: isIndexable()
      ? {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin', '/api/', '/catalogo?', '/camisetas/*?'],
        }
      : { userAgent: '*', disallow: '/' },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
