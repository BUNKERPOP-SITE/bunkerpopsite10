import { z } from 'zod';
import { categories, type ManualProduct } from './model';
import collection from './collection.json';

const label = z.string().trim().min(1);
const entry = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: label,
  createdAt: z.iso.date(),
  photos: z
    .array(z.string().regex(/^[a-z0-9_-]+\.(?:webp|png|jpe?g|avif)$/))
    .min(1),
  description: z.string().trim().default(''),
  price: z.number().positive().optional(),
  categories: z.array(z.enum(categories.map((c) => c.slug))).default([]),
  variants: z
    .array(
      z
        .strictObject({
          size: label.optional(),
          color: label.optional(),
        })
        .refine((v) => v.size || v.color),
    )
    .default([]),
  featured: z.boolean().default(false),
});

export function readCollection(input: unknown): ManualProduct[] {
  const items = z
    .array(entry)
    .refine(
      (rows) => new Set(rows.map((p) => p.slug)).size === rows.length,
      'Cada camiseta precisa de um slug único.',
    )
    .parse(input);
  return items.map(({ photos, variants, ...item }) => ({
    ...item,
    id: `manual-${item.slug}`,
    source: 'manual',
    images: photos.map((photo) => `/colecao/${item.slug}/${photo}`),
    price: item.price ?? null,
    currency: 'BRL',
    variants,
    sizes: [...new Set(variants.flatMap((v) => (v.size ? [v.size] : [])))],
    colors: [...new Set(variants.flatMap((v) => (v.color ? [v.color] : [])))],
    status: 'active',
    hidden: false,
    available: false,
    permalink: null,
  }));
}

export function isManual(
  mode = process.env.CATALOG_MODE,
  count = collection.length,
) {
  return mode === 'manual' || (!mode && count > 0);
}

export const manualProducts = readCollection(collection);
