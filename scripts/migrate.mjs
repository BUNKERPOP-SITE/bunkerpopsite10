import postgres from 'postgres';
import { readFile, readdir } from 'node:fs/promises';
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const directory = new URL('../migrations/', import.meta.url);
// Cada migração é idempotente; todas são aplicadas em ordem a cada execução.
const files = (await readdir(directory))
  .filter((file) => /^\d{3}_[a-z0-9_]+\.sql$/.test(file))
  .sort();
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
try {
  for (const file of files) {
    await sql.unsafe(await readFile(new URL(file, directory), 'utf8'));
    console.log(`Migration ${file} applied.`);
  }
} finally {
  await sql.end();
}
