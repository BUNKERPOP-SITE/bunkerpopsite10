import 'server-only';
import { randomUUID } from 'node:crypto';
import { database } from './client';
import { writeWithLease } from './lease.repository';
export interface Connection {
  seller_id: string;
  encrypted_tokens: string;
  expires_at: Date;
  requires_reauth: boolean;
  last_error: string | null;
}
export const integrationRepository = {
  async connection(): Promise<Connection | null> {
    const sql = database();
    const rows = await sql<
      Connection[]
    >`SELECT * FROM integration WHERE id = 1`;
    return rows[0] ?? null;
  },
  async save(seller: string, encrypted: string, expires: Date, owner: string) {
    await writeWithLease(owner, async (sql) => {
      const rows =
        await sql`INSERT INTO integration (id, seller_id, encrypted_tokens, expires_at) VALUES (1, ${seller}, ${encrypted}, ${expires}) ON CONFLICT (id) DO UPDATE SET encrypted_tokens = EXCLUDED.encrypted_tokens, expires_at = EXCLUDED.expires_at, requires_reauth = false, last_error = NULL WHERE integration.seller_id = EXCLUDED.seller_id RETURNING id`;
      if (!rows.length) throw new Error('seller_mismatch');
    });
  },
  async markRefreshPending(owner: string) {
    await writeWithLease(owner, async (sql) => {
      await sql`UPDATE integration SET requires_reauth = true WHERE id = 1`;
    });
  },
  async error(code: string) {
    const sql = database();
    await sql`UPDATE integration SET last_error = ${code} WHERE id = 1`;
  },
  async clearError() {
    const sql = database();
    await sql`UPDATE integration SET last_error = NULL WHERE id = 1`;
  },
  async withLease<T>(run: (owner: string) => Promise<T>): Promise<T> {
    const sql = database();
    const owner = randomUUID();
    const acquired =
      await sql`INSERT INTO operation_lease (id, owner, expires_at) VALUES (1, ${owner}, now() + interval '180 seconds') ON CONFLICT (id) DO UPDATE SET owner = EXCLUDED.owner, expires_at = EXCLUDED.expires_at WHERE operation_lease.expires_at < now() RETURNING owner`;
    if (!acquired.length) throw new Error('integration_busy');
    try {
      return await run(owner);
    } finally {
      await sql`DELETE FROM operation_lease WHERE id = 1 AND owner = ${owner}`;
    }
  },
  async allowLogin(): Promise<boolean> {
    const sql = database();
    const rows = await sql<
      { attempts: number }[]
    >`INSERT INTO login_rate_limit (id, attempts, window_started) VALUES (1, 1, now()) ON CONFLICT (id) DO UPDATE SET attempts = CASE WHEN login_rate_limit.window_started < now() - interval '15 minutes' THEN 1 ELSE login_rate_limit.attempts + 1 END, window_started = CASE WHEN login_rate_limit.window_started < now() - interval '15 minutes' THEN now() ELSE login_rate_limit.window_started END RETURNING attempts`;
    return rows[0].attempts <= 8;
  },
};
