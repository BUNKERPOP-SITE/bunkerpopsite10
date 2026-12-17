import {
  manualProductInput,
  maxPhotos,
  sizeOptions,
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

type RecordLink = {
  slug: string;
  reference: string | null;
  name?: string;
  draft?: boolean;
};

function sizeInfo(product: Product) {
  const name = product.name.trim().replace(/\s+/g, ' ');
  const tokens = name.split(' ');
  const sizes = product.sizes.map((size) => size.trim().toUpperCase());
  if (sizes.length > 1) return;
  const index = tokens.findLastIndex((token) =>
    sizeOptions.some((size) => size === token.toUpperCase()),
  );
  if (index < 1) return;
  const size = tokens[index].toUpperCase();
  if (sizes.length && sizes[0] !== size) return;
  const key = JSON.stringify([
    tokens.slice(0, index).join(' ').toLowerCase(),
    tokens
      .slice(index + 1)
      .join(' ')
      .toLowerCase(),
    product.price,
    product.colors.map((c) => c.toLowerCase()).sort(),
  ]);
  tokens.splice(index, 1);
  return { key, size, name: tokens.join(' ') };
}

function groupBySize(products: Product[]) {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const key = sizeInfo(product)?.key ?? product.id;
    const group = groups.get(key) ?? [];
    group.push(product);
    groups.set(key, group);
  }
  return [...groups.values()].flatMap((group) => {
    const sizes = new Set(group.map((item) => sizeInfo(item)?.size));
    if (sizes.size < 2) return group.map((item) => [item]);
    return [group.sort((a, b) => a.id.localeCompare(b.id))];
  });
}

function combine(group: Product[], primary: Product) {
  const info = sizeInfo(primary);
  if (!info || group.length === 1) return primary;
  const variants = new Map<string, Product['variants'][number]>();
  for (const item of group) {
    if (!item.available) continue;
    const size = sizeInfo(item)?.size;
    for (const variant of item.variants.length ? item.variants : [{}]) {
      const color = variant.color;
      variants.set(JSON.stringify([size, color]), { size, color });
    }
  }
  const order: readonly string[] = sizeOptions;
  return {
    ...primary,
    name: info.name,
    variants: [...variants.values()].sort(
      (a, b) => order.indexOf(a.size ?? '') - order.indexOf(b.size ?? ''),
    ),
  };
}

export function prepareImports(
  products: Product[],
  records: RecordLink[],
  previous: Record<string, string> = {},
) {
  const bySlug = new Map(records.map((row) => [row.slug, row]));
  const linked = new Map<string, RecordLink>();
  for (const record of records) {
    const url = safePermalink(record.reference);
    if (url) {
      const key = listingKey(url);
      if (!linked.has(key) || !record.draft) linked.set(key, record);
    }
  }
  const drafts: ManualProductInput[] = [];
  const updates: Pick<ManualProductInput, 'slug' | 'name' | 'variants'>[] = [];
  const merged: Record<string, string> = {};
  let existing = 0;
  // Uma variação pode sair da busca quando acaba o estoque.
  for (const [slug, keeper] of Object.entries(previous)) {
    if (bySlug.has(keeper) && bySlug.get(slug)?.draft !== false)
      merged[slug] = keeper;
  }
  const eligible = products.filter(
    (p) =>
      p.source === 'mercadolivre' &&
      p.status === 'active' &&
      safePermalink(p.permalink) &&
      /^MLB\d+$/.test(p.id),
  );
  let skipped = products.length - eligible.length;
  const activeSlugs = new Set(eligible.map((item) => item.id.toLowerCase()));
  let grouped = 0;
  for (const group of groupBySize(eligible)) {
    const matches = new Map<RecordLink, Product>();
    for (const item of group) {
      const keys = [listingKey(item.permalink!), item.id, item.userProductId];
      for (const key of keys) {
        const row = key && linked.get(key);
        if (row) matches.set(row, item);
      }
      const slug = item.id.toLowerCase();
      const prior = bySlug.get(merged[slug]);
      if (
        prior &&
        activeSlugs.has(prior.slug) &&
        !group.some((member) => member.id.toLowerCase() === prior.slug)
      ) {
        delete merged[slug];
      } else if (prior && !matches.has(prior)) matches.set(prior, item);
      const imported = bySlug.get(slug);
      if (imported) matches.set(imported, item);
    }
    grouped += group.length - 1;
    const rows = [...matches.keys()];
    const keeper =
      rows.find((row) => !row.draft) ??
      rows.find((row) => !merged[row.slug]) ??
      rows[0];
    if (keeper) delete merged[keeper.slug];
    const primary =
      matches.get(keeper) ?? group.find((item) => item.available) ?? group[0];
    const product = combine(group, primary);
    const slug = product.id.toLowerCase();
    const name = product.name.trim().slice(0, 160);
    const draft = manualProductInput.safeParse({
      slug,
      name,
      reference: safePermalink(product.permalink),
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
    if (group.length > 1) {
      const target = keeper?.slug ?? slug;
      for (const item of group) {
        const member = item.id.toLowerCase();
        if (member !== target && !bySlug.has(member)) merged[member] = target;
      }
    }
    if (keeper) {
      existing++;
      if (group.length > 1) {
        for (const row of rows) {
          if (!row.draft) continue;
          const item = matches.get(row)!;
          if (row.name !== item.name && row.name !== name) continue;
          if (row === keeper)
            updates.push({
              slug: row.slug,
              name,
              variants: draft.data.variants,
            });
          else merged[row.slug] = keeper.slug;
        }
      }
      continue;
    }
    drafts.push(draft.data);
    linked.set(listingKey(product.permalink!), draft.data);
  }
  return { drafts, existing, skipped, updates, merged, grouped };
}
