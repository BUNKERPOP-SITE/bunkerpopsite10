import 'server-only';
import type { TransactionSql } from 'postgres';
import { database } from './client';

// Validate and hold the lease row while writing, so a suspended invocation
// cannot overwrite data after another instance takes over an expired lease.
export async function writeWithLease<T>(
  owner: string,
  run: (sql: TransactionSql) => Promise<T>,
) {
  return database().begin(async (sql) => {
    const rows =
      await sql`SELECT owner FROM operation_lease WHERE id = 1 AND owner = ${owner} AND expires_at > now() FOR UPDATE`;
    if (!rows.length) throw new Error('integration_busy');
    return run(sql);
  });
}
