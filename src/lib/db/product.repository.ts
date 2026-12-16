import 'server-only';
import { database } from './client';
import {
  manualProductInput,
  manualProductRecord,
  type ManualProductInput,
  type ManualProductRecord,
} from '../catalog/manual';

type Sql = ReturnType<typeof database>;

function select(sql: Sql) {
  return sql`SELECT slug, name, description, price::float8 AS price, categories, variants, sections, measurements, photos, featured, hidden, reference, to_char(created_at, 'YYYY-MM-DD') AS "createdAt" FROM manual_products`;
}
function parse(rows: readonly unknown[]): ManualProductRecord[] {
  return rows.map((row) => manualProductRecord.parse(row));
}
function columns(sql: Sql, input: ManualProductInput) {
  const data = manualProductInput.parse(input);
  return {
    ...data,
    categories: sql.json(data.categories),
    variants: sql.json(data.variants),
    sections: sql.json(data.sections),
    measurements: sql.json(data.measurements),
    photos: sql.json(data.photos),
  };
}

export const productRepository = {
  async list(): Promise<ManualProductRecord[]> {
    const sql = database();
    return parse(
      await sql`${select(sql)} ORDER BY featured DESC, created_at DESC, name`,
    );
  },
  async findBySlug(slug: string): Promise<ManualProductRecord | null> {
    const sql = database();
    return parse(await sql`${select(sql)} WHERE slug = ${slug}`)[0] ?? null;
  },
  /** Lança `slug_taken` se já existir uma peça com o mesmo endereço. */
  async create(input: ManualProductInput) {
    const sql = database();
    const c = columns(sql, input);
    const rows =
      await sql`INSERT INTO manual_products (slug, name, description, price, categories, variants, sections, measurements, photos, featured, hidden, reference) VALUES (${c.slug}, ${c.name}, ${c.description}, ${c.price}, ${c.categories}, ${c.variants}, ${c.sections}, ${c.measurements}, ${c.photos}, ${c.featured}, ${c.hidden}, ${c.reference}) ON CONFLICT (slug) DO NOTHING RETURNING slug`;
    if (!rows.length) throw new Error('slug_taken');
  },
  /** O endereço (slug) não muda depois de criado. Lança `product_not_found`. */
  async update(slug: string, input: ManualProductInput) {
    const sql = database();
    const c = columns(sql, { ...input, slug });
    const rows =
      await sql`UPDATE manual_products SET name = ${c.name}, description = ${c.description}, price = ${c.price}, categories = ${c.categories}, variants = ${c.variants}, sections = ${c.sections}, measurements = ${c.measurements}, photos = ${c.photos}, featured = ${c.featured}, hidden = ${c.hidden}, reference = ${c.reference}, updated_at = now() WHERE slug = ${slug} RETURNING slug`;
    if (!rows.length) throw new Error('product_not_found');
  },
  /** Remove a peça e devolve as URLs das fotos dela, ou null se não existia. */
  async remove(slug: string): Promise<string[] | null> {
    const sql = database();
    const rows = await sql<
      { photos: { url: string }[] }[]
    >`DELETE FROM manual_products WHERE slug = ${slug} RETURNING photos`;
    return rows.length ? rows[0].photos.map((photo) => photo.url) : null;
  },
};
