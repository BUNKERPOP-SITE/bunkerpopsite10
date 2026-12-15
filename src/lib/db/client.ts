import 'server-only';
import postgres from 'postgres';
let sql: ReturnType<typeof postgres> | undefined;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error('database_not_configured');
  sql ??= postgres(process.env.DATABASE_URL, {
    max: 3,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 8,
  });
  return sql;
}
