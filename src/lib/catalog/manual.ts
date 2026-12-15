import { z } from 'zod';
import { categories, safePermalink, type ManualProduct } from './model';
import collection from './collection.json';

const label = z.string().trim().min(1);
const entry = z
  .strictObject({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: label,
    createdAt: z.iso.date(),
    photos: z
      .array(z.string().regex(/^[a-z0-9_-]+\.(?:webp|png|jpe?g|avif)$/))
      .min(1),
    photoAlts: z.array(label).optional(),
    sections: z
      .array(z.strictObject({ title: label, items: z.array(label).min(1) }))
      .optional(),
    reference: z
      .string()
      .refine((url) => !!safePermalink(url))
      .optional(),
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
  })
  .refine(
    (item) => !item.photoAlts || item.photoAlts.length === item.photos.length,
    'Informe uma descrição para cada foto.',
  );

export function readCollection(input: unknown): ManualProduct[] {
  const items = z
    .array(entry)
    .refine(
      (rows) => new Set(rows.map((p) => p.slug)).size === rows.length,
      'Cada camiseta precisa de um slug único.',
    )
    .parse(input);
  return items.map(({ photos, variants, ...item }) => ({
    name: item.name,
    slug: item.slug,
    createdAt: item.createdAt,
    description: item.description,
    categories: item.categories,
    featured: item.featured,
    sections: item.sections,
    photoAlts: item.photoAlts,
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
