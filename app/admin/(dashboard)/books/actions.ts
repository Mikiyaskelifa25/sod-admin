"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertSameOrigin } from "@/lib/admin/csrf";
import {
  linesToArray,
  validateBookInput,
  type BookInput,
} from "@/lib/admin/book-validation";
import type { BookFormState } from "@/lib/admin/book-form";
import {
  bookIdExists,
  deleteBook,
  getBook,
  listBooks,
  moveBook,
  saveBook,
  setBookStatus,
  type AdminBook,
  type BookStatus,
} from "@/lib/admin/store";
import { requireAdmin } from "@/lib/admin/session";

function parseForm(formData: FormData, id: string): BookInput {
  const optional = (key: string) => {
    const value = String(formData.get(key) ?? "").trim();
    return value || undefined;
  };
  const number = (key: string) => {
    const value = String(formData.get(key) ?? "").trim();
    return value === "" ? Number.NaN : Number(value);
  };
  const lines = (key: string) =>
    formData.getAll(key).flatMap((value) => linesToArray(String(value)));

  return {
    id,
    title: String(formData.get("title") ?? ""),
    subtitle: String(formData.get("subtitle") ?? ""),
    price: number("price"),
    compareAt: optional("compareAt") === undefined ? undefined : number("compareAt"),
    format: String(formData.get("format") ?? ""),
    size: String(formData.get("size") ?? ""),
    icon: String(formData.get("icon") ?? ""),
    featured: formData.get("featured") === "on",
    calculatorIds: formData.getAll("calculatorIds").map(String),
    chapters: lines("chapters"),
    includes: lines("includes"),
    status: String(formData.get("status") ?? "published") as BookStatus,
    sortOrder: number("sortOrder"),
    gumroadUrl: optional("gumroadUrl"),
    seoTitle: optional("seoTitle"),
    seoDescription: optional("seoDescription"),
    focusKeyword: optional("focusKeyword"),
  };
}

function revalidateCatalog(bookId?: string): void {
  revalidatePath("/pricing");
  revalidatePath("/books");
  revalidatePath("/");
  if (bookId) revalidatePath(`/books/${bookId}`);
  revalidatePath("/admin/books");
  revalidatePath("/admin");
}

async function persistBook(
  input: BookInput,
  adminEmail: string,
  creating: boolean,
): Promise<BookFormState | null> {
  const { value, errors } = validateBookInput(input);
  if (Object.keys(errors).length > 0) return { errors, values: input };

  if (creating && (await bookIdExists(value.id))) {
    return { errors: { id: "That book id already exists." }, values: input };
  }

  const existing = await getBook(value.id);
  if (!creating && !existing) return { error: "Book not found." };

  const books = await listBooks();
  const book: AdminBook = {
    ...value,
    sortOrder: creating
      ? books.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1
      : value.sortOrder,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await saveBook(book, adminEmail);
  revalidateCatalog(book.id);
  return null;
}

export async function createBookAction(
  _previous: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  await assertSameOrigin();
  const session = await requireAdmin();
  try {
    const input = parseForm(formData, String(formData.get("id") ?? ""));
    const failure = await persistBook(input, session.email, true);
    if (failure) return failure;
  } catch (error) {
    console.error("Could not create book", error);
    return { error: "Could not save the book. Check the fields and try again." };
  }
  redirect("/admin/books");
}

export async function updateBookAction(
  id: string,
  _previous: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  await assertSameOrigin();
  const session = await requireAdmin();
  try {
    const existing = await getBook(id);
    if (!existing) return { error: "Book not found." };
    const failure = await persistBook(parseForm(formData, id), session.email, false);
    if (failure) return failure;
  } catch (error) {
    console.error("Could not update book", error);
    return { error: "Could not update the book. Check the fields and try again." };
  }
  redirect("/admin/books");
}

export async function deleteBookAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const session = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  try {
    await deleteBook(id, session.email);
  } catch (error) {
    console.error("Could not delete book", error);
    return;
  }
  revalidateCatalog(id);
}

export async function setBookStatusAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const session = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as BookStatus;
  if (!id || !["draft", "published", "archived"].includes(status)) return;
  try {
    await setBookStatus(id, status, session.email);
  } catch (error) {
    console.error("Could not change book status", error);
    return;
  }
  revalidateCatalog(id);
}

export async function moveBookAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const session = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const direction = Number(formData.get("direction")) === -1 ? -1 : 1;
  try {
    await moveBook(id, direction, session.email);
  } catch (error) {
    console.error("Could not reorder books", error);
    return;
  }
  revalidateCatalog(id);
}
