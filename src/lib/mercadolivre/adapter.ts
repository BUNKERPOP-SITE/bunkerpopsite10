import { z } from 'zod';
import { safePermalink, slugify, type Product } from '../catalog/model';
const attributeSchema = z.object({
  id: z.string(),
  value_name: z.string().nullable().optional(),
});
export const itemSchema = z.object({
  id: z.string().regex(/^MLB\d+$/),
  user_product_id: z.string().nullish(),
  title: z.string(),
  price: z.number().nonnegative(),
  currency_id: z.string(),
  status: z.string(),
  permalink: z.string(),
  available_quantity: z.number().nonnegative().optional(),
  pictures: z.array(z.object({ secure_url: z.string().url() })).default([]),
  date_created: z.string(),
  attributes: z.array(attributeSchema).default([]),
  variations: z
    .array(
      z.object({
        available_quantity: z.number().nonnegative().optional(),
        attribute_combinations: z.array(attributeSchema).default([]),
      }),
    )
    .default([]),
});
export function mapItem(raw: unknown, description: string): Product {
  const item = itemSchema.parse(raw);
  if (item.currency_id !== 'BRL') throw new Error('unsupported_currency');
  const images = item.pictures
    .map((p) => p.secure_url)
    .filter((src) => {
      const url = new URL(src);
      return (
        url.protocol === 'https:' &&
        url.hostname === 'http2.mlstatic.com' &&
        !url.username &&
        !url.password
      );
    });
  if (!images.length) throw new Error('missing_product_images');
  const attr = (attributes: z.infer<typeof attributeSchema>[], key: string) =>
    attributes.find((a) => a.id === key)?.value_name ?? undefined;
  const variants = item.variations.length
    ? item.variations
        .filter((v) => (v.available_quantity ?? 0) > 0)
        .map((v) => ({
          size: attr(v.attribute_combinations, 'SIZE'),
          color: attr(v.attribute_combinations, 'COLOR'),
        }))
    : (item.available_quantity ?? 0) > 0
      ? [
          {
            size: attr(item.attributes, 'SIZE'),
            color: attr(item.attributes, 'COLOR'),
          },
        ]
      : [];
  return {
    id: item.id,
    userProductId: item.user_product_id ?? undefined,
    slug: `${slugify(item.title)}-${item.id.toLowerCase()}`,
    name: item.title,
    price: item.price,
    currency: 'BRL',
    description,
    images,
    categories: [],
    sizes: [...new Set(variants.flatMap((v) => (v.size ? [v.size] : [])))],
    colors: [...new Set(variants.flatMap((v) => (v.color ? [v.color] : [])))],
    variants,
    permalink: safePermalink(item.permalink),
    status:
      item.status === 'active'
        ? 'active'
        : item.status === 'paused'
          ? 'paused'
          : 'closed',
    available: item.variations.length
      ? item.variations.some((v) => (v.available_quantity ?? 0) > 0)
      : (item.available_quantity ?? 0) > 0,
    featured: false,
    hidden: false,
    createdAt: item.date_created,
    source: 'mercadolivre',
  };
}
