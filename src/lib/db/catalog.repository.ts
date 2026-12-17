import 'server-only';
import { z } from 'zod';
import { prepareImports } from '../catalog/import-listings';
import { database } from './client';
import { writeWithLease } from './lease.repository';
import { snapshotSchema, type Snapshot } from '../catalog/model';
export interface ProductOverride {
  product_id: string;
  featured: boolean;
  hidden: boolean;
  category: string;
}
export const catalogRepository = {
  async read(): Promise<Snapshot> {
    const sql = database();
    const [rows, overrides] = await Promise.all([
      sql<
        { payload: unknown }[]
      >`SELECT payload FROM catalog_snapshot WHERE id = 1`,
      sql<ProductOverride[]>`SELECT * FROM product_overrides`,
    ]);
    if (!rows.length) return { products: [], syncedAt: null };
    const snapshot = snapshotSchema.parse(rows[0].payload);
    const byId = new Map(overrides.map((o) => [o.product_id, o]));
    return {
      ...snapshot,
      products: snapshot.products.map((p) => {
        const override = byId.get(p.id);
        return override
          ? {
              ...p,
              featured: override.featured,
              hidden: override.hidden,
              categories: override.category
                ? [override.category]
                : p.categories,
            }
          : p;
      }),
    };
  },
  async replace(snapshot: Snapshot, owner: string, importManual = false) {
    const payload = snapshotSchema.parse(snapshot);
    await writeWithLease(owner, async (sql) => {
      if (importManual) {
        await sql`LOCK TABLE manual_products IN SHARE ROW EXCLUSIVE MODE`;
        const [previous] = await sql<
          { merged: unknown }[]
        >`SELECT payload->'manualImport'->'merged' AS merged FROM catalog_snapshot WHERE id=1`;
        const aliases = z
          .record(z.string(), z.string())
          .parse(previous?.merged ?? {});
        const records = await sql<
          {
            slug: string;
            reference: string | null;
            name: string;
            draft: boolean;
          }[]
        >`SELECT slug, reference, name,
          (slug ~ '^mlb[0-9]+$' AND hidden AND NOT featured AND hero_url IS NULL
           AND categories='[]' AND sections='[]' AND measurements='[]'
           AND photos->0->>'url' LIKE 'https://http2.mlstatic.com/%') AS draft
          FROM manual_products ORDER BY slug`;
        const { drafts, existing, skipped, updates, merged, grouped } =
          prepareImports(payload.products, records, aliases);
        if (drafts.length) {
          await sql`INSERT INTO manual_products (slug,name,description,price,variants,photos,hidden,reference)
            SELECT slug,name,description,price,variants,photos,true,reference
            FROM jsonb_to_recordset(${sql.json(drafts)}::jsonb)
              AS draft(slug text,name text,description text,price numeric,variants jsonb,photos jsonb,reference text)`;
        }
        if (updates.length) {
          await sql`UPDATE manual_products AS p SET name=d.name, variants=d.variants
            FROM jsonb_to_recordset(${sql.json(updates)}::jsonb) AS d(slug text,name text,variants jsonb)
            WHERE p.slug=d.slug`;
        }
        payload.manualImport = {
          created: drafts.length,
          existing,
          skipped,
          ...(grouped || Object.keys(merged).length ? { grouped, merged } : {}),
        };
      }
      await sql`INSERT INTO catalog_snapshot (id, payload) VALUES (1, ${sql.json(payload)}) ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`;
    });
  },
  async curate(
    productId: string,
    featured: boolean,
    hidden: boolean,
    category: string,
  ) {
    const sql = database();
    await sql`INSERT INTO product_overrides (product_id, featured, hidden, category) VALUES (${productId}, ${featured}, ${hidden}, ${category}) ON CONFLICT (product_id) DO UPDATE SET featured = EXCLUDED.featured, hidden = EXCLUDED.hidden, category = EXCLUDED.category`;
  },
};
