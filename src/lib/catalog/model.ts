import { z } from 'zod';

export const categories = [
  { slug: 'militares', name: 'Militar', code: '01' },
  { slug: 'tatico', name: 'Tático', code: '02' },
  { slug: 'geek', name: 'Geek', code: '03' },
  { slug: 'games', name: 'Games', code: '04' },
  { slug: 'cultura-pop', name: 'Cultura Pop', code: '05' },
  { slug: 'caveiras', name: 'Caveiras', code: '06' },
  { slug: 'autorais', name: 'Autorais', code: '07' },
];

export const productSchema = z.object({
  id: z.string(),
  userProductId: z.string().optional(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  price: z.number().nonnegative(),
  currency: z.literal('BRL'),
  images: z.array(z.string()).min(1),
  categories: z.array(z.string()),
  sizes: z.array(z.string()),
  colors: z.array(z.string()),
  variants: z.array(
    z.object({ size: z.string().optional(), color: z.string().optional() }),
  ),
  permalink: z.string().url().nullable(),
  status: z.enum(['active', 'paused', 'closed']),
  available: z.boolean(),
  featured: z.boolean(),
  hidden: z.boolean(),
  createdAt: z.string(),
  source: z.enum(['demo', 'mercadolivre']),
});
export type Product = z.infer<typeof productSchema>;
export type ManualProduct = Omit<
  Product,
  'source' | 'price' | 'permalink' | 'available'
> & {
  source: 'manual';
  heroPhoto?: { url: string; alt: string };
  photoAlts?: string[];
  sections?: { title: string; items: string[] }[];
  /** Medidas em centímetros por tamanho; vazio quando a peça não tem tabela. */
  measurements?: {
    size: string;
    chest: number;
    length: number;
    shoulders: number;
    sleeve: number;
  }[];
  price: number | null;
  /** Link do anúncio informado no cadastro; só leva ao anúncio, sem compra aqui. */
  permalink: string | null;
  available: false;
};
export type CatalogProduct = Product | ManualProduct;
export const snapshotSchema = z.object({
  products: z.array(productSchema),
  manualImport: z
    .object({
      merged: z.record(z.string(), z.string()).optional(),
      grouped: z.int().nonnegative().optional(),
      created: z.int().nonnegative(),
      existing: z.int().nonnegative(),
      skipped: z.int().nonnegative(),
    })
    .optional(),
  syncedAt: z.string().nullable(),
});
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Catalog = {
  products: CatalogProduct[];
  syncedAt: string | null;
  mode: 'demo' | 'manual' | 'live';
  stale: boolean;
  unavailable: boolean;
};
export type Filters = {
  q?: string;
  category?: string;
  size?: string;
  color?: string;
  min?: string;
  max?: string;
  sort?: string;
  page?: string;
};

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
export function formatPrice(price: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(price);
}
export function isPurchasable(product: CatalogProduct, stale: boolean) {
  return (
    !stale &&
    product.source === 'mercadolivre' &&
    product.status === 'active' &&
    product.available &&
    !product.hidden &&
    !!safePermalink(product.permalink)
  );
}
export function safePermalink(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (url.hostname === 'mercadolivre.com.br' ||
        url.hostname.endsWith('.mercadolivre.com.br'))
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export function filterProducts(
  products: CatalogProduct[],
  filters: Filters,
  pageSize = 12,
) {
  const query = slugify((filters.q ?? '').slice(0, 120));
  const minimum = filters.min?.trim() ? Number(filters.min) : NaN;
  const maximum = filters.max?.trim() ? Number(filters.max) : NaN;
  const items = products
    .filter((p) => !p.hidden && p.status === 'active')
    .filter((p) => !query || slugify(p.name).includes(query))
    .filter((p) => !filters.category || p.categories.includes(filters.category))
    .filter(
      (p) =>
        !Number.isFinite(minimum) || (p.price !== null && p.price >= minimum),
    )
    .filter(
      (p) =>
        !Number.isFinite(maximum) || (p.price !== null && p.price <= maximum),
    )
    .filter(
      (p) =>
        (!filters.size && !filters.color) ||
        p.variants.some(
          (v) =>
            (!filters.size || v.size === filters.size) &&
            (!filters.color || v.color === filters.color),
        ),
    );
  if (filters.sort === 'price-asc' || filters.sort === 'price-desc') {
    const direction = filters.sort === 'price-asc' ? 1 : -1;
    items.sort((a, b) => {
      if (a.price === null || b.price === null)
        return Number(a.price === null) - Number(b.price === null);
      return direction * (a.price - b.price);
    });
  } else if (filters.sort === 'newest')
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  else
    items.sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const requested = Number(filters.page);
  const page = Math.max(
    1,
    Math.min(pages, Number.isInteger(requested) ? requested : 1),
  );
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    total: items.length,
    pages,
    page,
  };
}
