import { z } from 'zod';
import { categories, safePermalink, type ManualProduct } from './model';

export const sizeOptions = ['PP', 'P', 'M', 'G', 'GG', 'XG'] as const;
export const maxPhotos = 8;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const label = z.string().trim().min(1);
const localPhoto =
  /^\/colecao\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9_-]+\.(?:webp|png|jpe?g|avif)$/;

/** Fotos do repositório (public/colecao) ou do Vercel Blob público. */
export function isAllowedPhotoUrl(value: string) {
  if (localPhoto.test(value)) return true;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(url.hostname)
    );
  } catch {
    return false;
  }
}

export const sectionSchema = z.strictObject({
  title: label.max(80),
  items: z.array(label.max(500)).min(1).max(30),
});
export const photoSchema = z.strictObject({
  url: z.string().refine(isAllowedPhotoUrl),
  alt: label.max(300),
});
const variantSchema = z
  .strictObject({ size: label.optional(), color: label.optional() })
  .refine((v) => v.size || v.color);

/** Dados de uma peça, como gravados no banco. */
export const manualProductInput = z.strictObject({
  slug: z.string().max(120).regex(slugPattern),
  name: label.max(160),
  description: z.string().trim().max(5000).default(''),
  price: z.number().positive().max(99_999_999.99).nullable().default(null),
  categories: z
    .array(z.enum(categories.map((c) => c.slug)))
    .max(categories.length)
    .default([]),
  variants: z.array(variantSchema).max(100).default([]),
  sections: z.array(sectionSchema).max(10).default([]),
  photos: z.array(photoSchema).min(1).max(maxPhotos),
  featured: z.boolean().default(false),
  hidden: z.boolean().default(false),
  reference: z
    .string()
    .refine((url) => !!safePermalink(url))
    .nullable()
    .default(null),
});
export type ManualProductInput = z.infer<typeof manualProductInput>;

export const manualProductRecord = manualProductInput.extend({
  createdAt: z.iso.date(),
});
export type ManualProductRecord = z.infer<typeof manualProductRecord>;

/**
 * Converte o valor digitado ("89,90", "1.234,56", "R$ 89,90" ou "89.90").
 * Vazio vira null (sem valor); texto inválido, zero ou negativo vira undefined.
 */
export function parsePrice(text: string): number | null | undefined {
  const value = text.replace(/R\$/i, '').replace(/\s/g, '');
  if (!value) return null;
  let normalized: string;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(value))
    normalized = value.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(?:,\d{1,2})?$/.test(value))
    normalized = value.replace(',', '.');
  else if (/^\d+\.\d{1,2}$/.test(value)) normalized = value;
  else return undefined;
  const price = Number(normalized);
  return price > 0 && price <= 99_999_999.99 ? price : undefined;
}

/** Tamanhos e cores marcados valem em todas as combinações. */
export function buildVariants(sizes: readonly string[], colors: string[]) {
  if (!sizes.length) return colors.map((color) => ({ color }));
  if (!colors.length) return sizes.map((size) => ({ size }));
  return sizes.flatMap((size) => colors.map((color) => ({ size, color })));
}

export function toManualProduct(record: ManualProductRecord): ManualProduct {
  const { photos, variants } = record;
  return {
    id: `manual-${record.slug}`,
    source: 'manual',
    slug: record.slug,
    name: record.name,
    description: record.description,
    createdAt: record.createdAt,
    categories: record.categories,
    featured: record.featured,
    hidden: record.hidden,
    sections: record.sections,
    images: photos.map((photo) => photo.url),
    photoAlts: photos.map((photo) => photo.alt),
    price: record.price,
    currency: 'BRL',
    variants,
    sizes: [...new Set(variants.flatMap((v) => (v.size ? [v.size] : [])))],
    colors: [...new Set(variants.flatMap((v) => (v.color ? [v.color] : [])))],
    status: 'active',
    available: false,
    permalink: safePermalink(record.reference),
  };
}

export function isManual(mode = process.env.CATALOG_MODE) {
  return mode === 'manual';
}
