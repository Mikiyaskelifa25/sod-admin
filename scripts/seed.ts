import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { BOOKS } from "../lib/books.ts";
import { getPool } from "../lib/admin/db.ts";
import { hashPassword } from "../lib/admin/password.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const schema = await readFile(new URL("../lib/admin/schema.sql", import.meta.url), "utf8");
const pool = getPool();

try {
  await pool.query(schema);

  for (const [index, book] of BOOKS.entries()) {
    await pool.query(
      `INSERT INTO books (
        id, title, subtitle, price_cents, compare_at_cents, format, size,
        icon, featured, calculator_ids, chapters, includes, status, sort_order,
        checkout_url, seo_title, seo_description, focus_keyword
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'published', $13, $14, $15, $16, $17)
       ON CONFLICT (id) DO NOTHING`,
      [
        book.id,
        book.title,
        book.subtitle,
        Math.round(book.price * 100),
        book.compareAt === undefined ? null : Math.round(book.compareAt * 100),
        book.format,
        book.size,
        book.icon,
        false,
        book.calculatorIds,
        book.chapters,
        book.includes,
        index,
        book.gumroadUrl ?? null,
        book.seoTitle ?? null,
        book.seoDescription ?? null,
        book.focusKeyword ?? null,
      ],
    );
  }

  const featured = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM books WHERE featured`,
  );
  if ((featured.rows[0]?.total ?? 0) === 0) {
    await pool.query(`UPDATE books SET featured = TRUE WHERE id = 'complete-bundle'`);
  }
  await pool.query(`
    UPDATE books SET featured = FALSE
      WHERE featured AND id NOT IN (
        SELECT id FROM books WHERE featured ORDER BY sort_order, created_at LIMIT 1
      );
    CREATE UNIQUE INDEX IF NOT EXISTS books_one_featured ON books (featured) WHERE featured;
  `);

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const existing = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM admins`,
    );
    if ((existing.rows[0]?.total ?? 0) === 0) {
      await pool.query(
        `INSERT INTO admins (name, email, password_hash) VALUES ($1, $2, $3)`,
        ["Site owner", email, await hashPassword(password)],
      );
      console.log("First admin seeded.");
    } else {
      console.log("Admin already exists; seed skipped.");
    }
  } else {
    console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD to seed the first admin.");
  }

  console.log(`Book catalog ready; ${BOOKS.length} records checked.`);
} finally {
  await pool.end();
}
