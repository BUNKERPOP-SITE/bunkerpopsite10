import {
  manualProductInput,
  maxPhotos,
  type ManualProductInput,
} from './manual';
import { safePermalink, type Product } from './model';

function listingKey(reference: string) {
  const url = new URL(reference);
  const id = url.pathname.match(/(?:^|\/)(MLBU?)-?(\d+)(?=[-/]|$)/i);
  return id
    ? id[1].toUpperCase() + id[2]
    : url.origin + url.pathname.replace(/\/$/, '');
}

export function prepareImports(
  products: Product[],
  records: { slug: string; reference: string | null }[],
) {
  const slugs = new Set(records.map((row) => row.slug));
  const linked = new Set<string>();
  for (const record of records) {
    const url = safePermalink(record.reference);
    if (url) linked.add(listingKey(url));
  }
  const drafts: ManualProductInput[] = [];
  let existing = 0;
  let skipped = 0;
  for (const product of products) {
    const reference = safePermalink(product.permalink);
    if (
      product.source !== 'mercadolivre' ||
      product.status !== 'active' ||
      !reference ||
      !/^MLB\d+$/.test(product.id)
    ) {
      skipped++;
      continue;
    }
    const slug = product.id.toLowerCase();
    const key = listingKey(reference);
    if (
      slugs.has(slug) ||
      linked.has(key) ||
      linked.has(product.id) ||
      (product.userProductId && linked.has(product.userProductId))
    ) {
      existing++;
      continue;
    }
    const name = product.name.trim().slice(0, 160);
    const draft = manualProductInput.safeParse({
      slug,
      name,
      reference,
      hidden: true,
      description: product.description.slice(0, 5000),
      price: product.price || null,
      variants: product.variants.filter((v) => v.size || v.color),
      photos: product.images
        .slice(0, maxPhotos)
        .map((url, index) => ({ url, alt: name + ' — foto ' + (index + 1) })),
    });
    if (!draft.success) {
      skipped++;
      continue;
    }
    drafts.push(draft.data);
    linked.add(key);
    slugs.add(slug);
  }
  return { drafts, existing, skipped };
}
