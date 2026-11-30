import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __lltbPageViewPool?: Pool;
};

const TRANSIENT_ERRORS = [
  "timeout exceeded when trying to connect",
  "connection terminated unexpectedly",
  "connect etimedout",
  "econnreset",
  "econnrefused",
  "etimedout",
];

export function isTransientDatabaseError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return TRANSIENT_ERRORS.some((fragment) => message.includes(fragment));
}

export async function withDatabaseRetry<T>(
  operation: () => Promise<T>,
  attempts = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= attempts || !isTransientDatabaseError(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
}

export async function withDatabaseTimeout<T>(work: Promise<T>, ms = 8_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Database request timed out")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Postgres connection string to .env.local before using the book catalog.",
    );
  }
  try {
    const parsed = new URL(url);
    const sslMode = parsed.searchParams.get("sslmode");
    if (sslMode === "prefer" || sslMode === "require" || sslMode === "verify-ca") {
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

function databaseSsl(): boolean | { rejectUnauthorized: boolean } | undefined {
  if (process.env.DATABASE_SSL === "false") return false;
  if (process.env.DATABASE_SSL === "true") return { rejectUnauthorized: true };
  return undefined;
}

export function getPool(): Pool {
  if (!globalForDb.__lltbPageViewPool) {
    globalForDb.__lltbPageViewPool = new Pool({
      connectionString: requireDatabaseUrl(),
      ssl: databaseSsl(),
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 30_000,
    });
  }
  return globalForDb.__lltbPageViewPool;
}
