import type { Book } from "@/lib/books";
import { getPool, withDatabaseRetry } from "./db";

export type BookStatus = "draft" | "published" | "archived";

export interface AdminBook extends Book {
  status: BookStatus;
  sortOrder: number;
  gumroadUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuditEntry {
  id: number;
  adminEmail: string;
  bookId: string;
  action: string;
  before: unknown;
  after: unknown;
  createdAt: string;
}

interface BookRow {
  id: string;
  title: string;
  subtitle: string;
  price_cents: number;
  compare_at_cents: number | null;
  format: string;
  size: string;
  icon: string;
  featured: boolean;
  calculator_ids: string[];
  chapters: string[];
  includes: string[];
  status: BookStatus;
  sort_order: number;
  checkout_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  focus_keyword: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface AdminRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date | string;
}

interface AuditRow {
  id: number;
  admin_email: string;
  book_id: string;
  action: string;
  before: unknown;
  after: unknown;
  created_at: Date | string;
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : value;
}

async function getBookOnClient(
  client: import("pg").PoolClient,
  id: string,
): Promise<AdminBook | null> {
  const result = await client.query<BookRow>(
    `SELECT ${BOOK_COLUMNS} FROM books WHERE id = $1`,
    [id],
  );
  const row = result.rows[0];
  return row ? toAdminBook(row) : null;
}

function toAdminBook(row: BookRow): AdminBook {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    price: row.price_cents / 100,
    compareAt: row.compare_at_cents === null ? undefined : row.compare_at_cents / 100,
    format: row.format,
    size: row.size,
    icon: row.icon,
    featured: row.featured,
    calculatorIds: row.calculator_ids ?? [],
    chapters: row.chapters ?? [],
    includes: row.includes ?? [],
    status: row.status,
    sortOrder: row.sort_order,
    gumroadUrl: row.checkout_url ?? undefined,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    focusKeyword: row.focus_keyword ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function toAdminUser(row: AdminRow): AdminUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: iso(row.created_at),
  };
}

function toAuditEntry(row: AuditRow): AuditEntry {
  return {
    id: row.id,
    adminEmail: row.admin_email,
    bookId: row.book_id,
    action: row.action,
    before: row.before,
    after: row.after,
    createdAt: iso(row.created_at),
  };
}

export const GUMROAD_URL_SETTING_KEY = "gumroad_product_url";

export async function getSiteSetting(key: string): Promise<string> {
  try {
    const result = await withDatabaseRetry(() =>
      getPool().query<{ value: string }>(
        `SELECT value FROM site_settings WHERE key = $1`,
        [key],
      ),
    );
    return result.rows[0]?.value ?? "";
  } catch {
    return "";
  }
}

export async function setSiteSetting(
  key: string,
  value: string,
  adminEmail: string,
): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO site_settings (key, value, updated_at) VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [key, value],
    );
    await client.query(
      `INSERT INTO admin_audit_log (admin_email, book_id, action, before, after)
       VALUES ($1, $2, 'setting:update', NULL, $3)`,
      [adminEmail, `site:${key}`, JSON.stringify({ key, value })],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function bookValues(book: AdminBook): unknown[] {
  return [
    book.id,
    book.title,
    book.subtitle,
    Math.round(book.price * 100),
    book.compareAt === undefined ? null : Math.round(book.compareAt * 100),
    book.format,
    book.size,
    book.icon,
    book.featured,
    book.calculatorIds,
    book.chapters,
    book.includes,
    book.status,
    book.sortOrder,
    book.gumroadUrl || null,
    book.seoTitle || null,
    book.seoDescription || null,
    book.focusKeyword || null,
  ];
}

const BOOK_COLUMNS = `
  id, title, subtitle, price_cents, compare_at_cents, format, size, icon,
  featured, calculator_ids, chapters, includes, status, sort_order,
  checkout_url, seo_title, seo_description, focus_keyword, created_at, updated_at
`;

export async function listBooks(): Promise<AdminBook[]> {
  const result = await withDatabaseRetry(() =>
    getPool().query<BookRow>(
      `SELECT ${BOOK_COLUMNS} FROM books ORDER BY sort_order ASC, created_at ASC`,
    ),
  );
  return result.rows.map(toAdminBook);
}

export async function listPublishedBooks(): Promise<AdminBook[]> {
  const result = await withDatabaseRetry(
    () =>
      getPool().query<BookRow>(
        `SELECT ${BOOK_COLUMNS} FROM books
         WHERE status = 'published'
         ORDER BY sort_order ASC, created_at ASC`,
      ),
    1,
  );
  return result.rows.map(toAdminBook);
}

export async function getBook(id: string): Promise<AdminBook | null> {
  const result = await withDatabaseRetry(() =>
    getPool().query<BookRow>(
      `SELECT ${BOOK_COLUMNS} FROM books WHERE id = $1`,
      [id],
    ),
  );
  const row = result.rows[0];
  return row ? toAdminBook(row) : null;
}

export async function getPublishedBook(id: string): Promise<AdminBook | null> {
  const book = await getBook(id);
  return book?.status === "published" ? book : null;
}

export async function bookIdExists(id: string): Promise<boolean> {
  const result = await withDatabaseRetry(() =>
    getPool().query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM books WHERE id = $1) AS exists`,
      [id],
    ),
  );
  return Boolean(result.rows[0]?.exists);
}

export async function saveBook(book: AdminBook, adminEmail: string): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await getBookOnClient(client, book.id);
    if (book.featured) {
      await client.query("UPDATE books SET featured = FALSE WHERE id <> $1", [book.id]);
    }
    if (existing) {
      await client.query(
        `UPDATE books SET
          title = $2, subtitle = $3, price_cents = $4, compare_at_cents = $5,
          format = $6, size = $7, icon = $8, featured = $9,
          calculator_ids = $10, chapters = $11, includes = $12,
          status = $13, sort_order = $14, checkout_url = $15,
          seo_title = $16, seo_description = $17, focus_keyword = $18,
          updated_at = NOW()
         WHERE id = $1`,
        bookValues(book),
      );
    } else {
      await client.query(
        `INSERT INTO books (
          id, title, subtitle, price_cents, compare_at_cents, format, size,
          icon, featured, calculator_ids, chapters, includes, status,
          sort_order, checkout_url, seo_title, seo_description, focus_keyword
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        bookValues(book),
      );
    }
    await client.query(
      `INSERT INTO admin_audit_log (admin_email, book_id, action, before, after)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        adminEmail,
        book.id,
        existing ? "update" : "create",
        existing ? JSON.stringify(existing) : null,
        JSON.stringify(book),
      ],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function setBookStatus(
  id: string,
  status: BookStatus,
  adminEmail: string,
): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await getBookOnClient(client, id);
    if (!existing) throw new Error(`Book ${id} not found`);
    await client.query(
      `UPDATE books SET status = $2, updated_at = NOW() WHERE id = $1`,
      [id, status],
    );
    await client.query(
      `INSERT INTO admin_audit_log (admin_email, book_id, action, before, after)
       VALUES ($1, $2, $3, $4, $5)`,
      [adminEmail, id, `status:${status}`, JSON.stringify(existing), JSON.stringify({ ...existing, status })],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteBook(id: string, adminEmail: string): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await getBookOnClient(client, id);
    if (!existing) throw new Error(`Book ${id} not found`);
    await client.query(`DELETE FROM books WHERE id = $1`, [id]);
    await client.query(
      `INSERT INTO admin_audit_log (admin_email, book_id, action, before, after)
       VALUES ($1, $2, 'delete', $3, NULL)`,
      [adminEmail, id, JSON.stringify(existing)],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function moveBook(
  id: string,
  direction: -1 | 1,
  adminEmail = "system",
): Promise<void> {
  const books = await listBooks();
  const index = books.findIndex((book) => book.id === id);
  const swapIndex = index + direction;
  if (index < 0 || swapIndex < 0 || swapIndex >= books.length) return;

  const current = books[index];
  const neighbor = books[swapIndex];
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`UPDATE books SET sort_order = $2 WHERE id = $1`, [
      current.id,
      neighbor.sortOrder,
    ]);
    await client.query(`UPDATE books SET sort_order = $2 WHERE id = $1`, [
      neighbor.id,
      current.sortOrder,
    ]);
    await client.query(
      `INSERT INTO admin_audit_log (admin_email, book_id, action, before, after)
       VALUES ($1, $2, 'reorder', $3, $4)`,
      [
        adminEmail,
        current.id,
        JSON.stringify({ id: current.id, sortOrder: current.sortOrder }),
        JSON.stringify({ id: current.id, sortOrder: neighbor.sortOrder }),
      ],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function listAudit(limit = 20): Promise<AuditEntry[]> {
  const result = await withDatabaseRetry(() =>
    getPool().query<AuditRow>(
      `SELECT id, admin_email, book_id, action, before, after, created_at
       FROM admin_audit_log ORDER BY created_at DESC LIMIT $1`,
      [limit],
    ),
  );
  return result.rows.map(toAuditEntry);
}

export async function getAdminByEmail(email: string): Promise<AdminUser | null> {
  const result = await withDatabaseRetry(() =>
    getPool().query<AdminRow>(
      `SELECT id, name, email, password_hash, created_at FROM admins WHERE email = $1`,
      [email.trim().toLowerCase()],
    ),
  );
  const row = result.rows[0];
  return row ? toAdminUser(row) : null;
}

export async function adminAccountsExist(): Promise<boolean> {
  const result = await withDatabaseRetry(() =>
    getPool().query<{ exists: boolean }>(`SELECT EXISTS(SELECT 1 FROM admins) AS exists`),
  );
  return Boolean(result.rows[0]?.exists);
}

export async function adminEmailExists(email: string): Promise<boolean> {
  const result = await withDatabaseRetry(() =>
    getPool().query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM admins WHERE email = $1) AS exists`,
      [email.trim().toLowerCase()],
    ),
  );
  return Boolean(result.rows[0]?.exists);
}

export async function createAdmin(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<void> {
  await getPool().query(
    `INSERT INTO admins (name, email, password_hash) VALUES ($1, $2, $3)`,
    [input.name, input.email.trim().toLowerCase(), input.passwordHash],
  );
}

export async function recordAudit(input: {
  adminEmail: string;
  bookId: string;
  action: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  await getPool().query(
    `INSERT INTO admin_audit_log (admin_email, book_id, action, before, after)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      input.adminEmail,
      input.bookId,
      input.action,
      input.before ? JSON.stringify(input.before) : null,
      input.after ? JSON.stringify(input.after) : null,
    ],
  );
}

export function bundleSavingsFor(books: AdminBook[]): number {
  const bundle = books.find((book) => book.id === "complete-bundle");
  if (!bundle) return 0;
  const cents = (value: number) => Math.round(value * 100);
  const singles = books
    .filter((book) => book.id !== "complete-bundle" && book.status === "published")
    .reduce((total, book) => total + cents(book.price), 0);
  return Math.max(0, singles - cents(bundle.price)) / 100;
}

