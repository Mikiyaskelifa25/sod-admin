import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { getPool } from "../lib/admin/db.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const adminSchema = await readFile(
  new URL("../lib/admin/schema.sql", import.meta.url),
  "utf8",
);

const pool = getPool();
try {
  await pool.query(adminSchema);
  await pool.query(`
    ALTER TABLE books ADD COLUMN IF NOT EXISTS subtitle TEXT NOT NULL DEFAULT '';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS price_cents INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS compare_at_cents INTEGER;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS format TEXT NOT NULL DEFAULT '';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS size TEXT NOT NULL DEFAULT '';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT 'leaf';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS calculator_ids TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS chapters TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS includes TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published';
    ALTER TABLE books ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS checkout_url TEXT;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS seo_title TEXT;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS seo_description TEXT;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS focus_keyword TEXT;
    ALTER TABLE books ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE books ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    UPDATE books SET featured = FALSE
      WHERE featured AND id NOT IN (
        SELECT id FROM books WHERE featured ORDER BY sort_order, created_at LIMIT 1
      );
    CREATE UNIQUE INDEX IF NOT EXISTS books_one_featured ON books (featured) WHERE featured;
  `);

  const invalidIds = await pool.query<{ id: string; title: string }>(
    `SELECT id, title FROM books WHERE id !~ '^[a-z0-9-]+$'`,
  );
  for (const row of invalidIds.rows) {
    const slug = (value: string) =>
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
    const base = slug(row.id) || slug(row.title) || `book-${Date.now().toString(36)}`;
    const taken = await pool.query(`SELECT 1 FROM books WHERE id = $1`, [base]);
    const next = taken.rowCount ? `${base}-${Date.now().toString(36)}` : base;
    await pool.query(`UPDATE books SET id = $1 WHERE id = $2`, [next, row.id]);
    await pool.query(`UPDATE admin_audit_log SET book_id = $1 WHERE book_id = $2`, [next, row.id]);
    console.log(`Normalized book id "${row.id}" to "${next}".`);
  }

  console.log("Database schema is ready.");
} finally {
  await pool.end();
}
