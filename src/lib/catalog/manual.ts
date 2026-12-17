import { z } from 'zod';
import { categories, safePermalink, type ManualProduct } from './model';

export const sizeOptions = ['PP', 'P', 'M', 'G', 'GG', 'XG'] as const;
export const maxPhotos = 8;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const label = z.string().trim().min(1);
const localPhoto =
  /^\/colecao\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9_-]+\.(?:webp|png|jpe?g|avif)$/;

/** Fotos do repositório (public/colecao) do Mercado Livre ou do Vercel Blob público. */
export function isAllowedPhotoUrl(value: string) {
  if (localPhoto.test(value)) return true;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      (url.hostname === 'http2.mlstatic.com' ||
        /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(url.hostname))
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
/** Colunas da tabela de medidas, em centímetros. */
export const measurementColumns = [
  { key: 'chest', label: 'Largura do peito' },
  { key: 'length', label: 'Altura da peça' },
  { key: 'shoulders', label: 'Largura dos ombros' },
  { key: 'sleeve', label: 'Comprimento da manga' },
] as const;
export type MeasurementKey = (typeof measurementColumns)[number]['key'];
const centimeters = z.number().positive().max(300);
export const measurementRowSchema = z.strictObject({
  size: z.enum(sizeOptions),
  chest: centimeters,
  length: centimeters,
  shoulders: centimeters,
  sleeve: centimeters,
});
export type MeasurementRow = z.infer<typeof measurementRowSchema>;
export const measurementsSchema = z
  .array(measurementRowSchema)
  .max(sizeOptions.length)
  .refine(
    (rows) => new Set(rows.map((r) => r.size)).size === rows.length,
    'Cada tamanho aparece uma vez na tabela.',
  );

/** Tabela publicada nos anúncios do Mercado Livre, usada como ponto de partida. */
export const defaultMeasurements: MeasurementRow[] = [
  { size: 'P', chest: 50, length: 65, shoulders: 44, sleeve: 17 },
  { size: 'M', chest: 52, length: 68, shoulders: 46, sleeve: 18 },
  { size: 'G', chest: 56, length: 70, shoulders: 48, sleeve: 19 },
  { size: 'GG', chest: 58, length: 72, shoulders: 50, sleeve: 20 },
];

/** Ordena as linhas do PP ao XG. */
export function sortMeasurements(rows: MeasurementRow[]) {
  return [...rows].sort(
    (a, b) => sizeOptions.indexOf(a.size) - sizeOptions.indexOf(b.size),
  );
}

/** Converte uma medida digitada ("50" ou "50,5"); inválida vira undefined. */
export function parseMeasurement(text: string): number | undefined {
  const value = text.trim();
  if (!/^\d{1,3}(?:[,.]\d)?$/.test(value)) return undefined;
  const number = Number(value.replace(',', '.'));
  return number > 0 && number <= 300 ? number : undefined;
}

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
  measurements: measurementsSchema.default([]),
  heroUrl: z.string().refine(isAllowedPhotoUrl).nullish(),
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
    measurements: sortMeasurements(record.measurements),
    images: photos.map((photo) => photo.url),
    heroPhoto: photos.find((p) => p.url === record.heroUrl),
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
