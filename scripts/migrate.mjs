import postgres from 'postgres';
import { readFile } from 'node:fs/promises';
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
try {
  await sql.unsafe(
    await readFile(
      new URL('../migrations/001_initial.sql', import.meta.url),
      'utf8',
    ),
  );
  console.log('Migration 001 applied.');
} finally {
  await sql.end();
}
