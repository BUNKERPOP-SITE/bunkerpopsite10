import 'server-only';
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
        const records = await sql<
          { slug: string; reference: string | null }[]
        >`SELECT slug, reference FROM manual_products`;
        const { drafts, existing, skipped } = prepareImports(
          payload.products,
          records,
        );
        if (drafts.length) {
          await sql`INSERT INTO manual_products (slug,name,description,price,variants,photos,hidden,reference)
            SELECT slug,name,description,price,variants,photos,true,reference
            FROM jsonb_to_recordset(${sql.json(drafts)}::jsonb)
              AS draft(slug text,name text,description text,price numeric,variants jsonb,photos jsonb,reference text)`;
        }
        payload.manualImport = { created: drafts.length, existing, skipped };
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
