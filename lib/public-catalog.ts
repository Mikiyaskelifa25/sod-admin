import { cache } from "react";
import { BOOKS } from "@/lib/books";
import { withDatabaseTimeout } from "@/lib/admin/db";
import {
  GUMROAD_URL_SETTING_KEY,
  getPublishedBook,
  getSiteSetting,
  listPublishedBooks,
  type AdminBook,
} from "@/lib/admin/store";

function seededBooks(): AdminBook[] {
  return BOOKS.map((book, index) => ({
    ...book,
    status: "published" as const,
    sortOrder: index,
    createdAt: "",
    updatedAt: "",
  }));
}

export async function getPublicCatalog(): Promise<{
  books: AdminBook[];
  fallbackUrl: string;
}> {
  try {
    const [books, fallbackUrl] = await Promise.all([
      withDatabaseTimeout(listPublishedBooks()),
      getSiteSetting(GUMROAD_URL_SETTING_KEY),
    ]);
    return { books, fallbackUrl };
  } catch (error) {
    console.error("Published catalog unavailable; using the seeded catalog.", error);
    return { books: seededBooks(), fallbackUrl: "" };
  }
}

export const getPublicBook = cache(async (id: string): Promise<AdminBook | null> => {
  try {
    return await withDatabaseTimeout(getPublishedBook(id));
  } catch (error) {
    console.error("Published book lookup unavailable; using the seeded catalog.", error);
    return seededBooks().find((book) => book.id === id) ?? null;
  }
});

export async function getGumroadFallback(): Promise<string> {
  return getSiteSetting(GUMROAD_URL_SETTING_KEY);
}
