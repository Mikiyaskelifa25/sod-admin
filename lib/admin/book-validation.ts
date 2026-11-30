import { bookSchema } from "./schemas";
import type { AdminBook, BookStatus } from "./store";

export interface BookInput {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  compareAt?: number;
  format: string;
  size: string;
  icon: string;
  featured: boolean;
  calculatorIds: string[];
  chapters: string[];
  includes: string[];
  status: BookStatus;
  sortOrder: number;
  gumroadUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  focusKeyword?: string;
}

export type BookErrors = Partial<Record<keyof BookInput | "form", string>>;

export function linesToArray(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function bookToInput(book: AdminBook): BookInput {
  return {
    id: book.id,
    title: book.title,
    subtitle: book.subtitle,
    price: book.price,
    compareAt: book.compareAt,
    format: book.format,
    size: book.size,
    icon: book.icon,
    featured: Boolean(book.featured),
    calculatorIds: book.calculatorIds,
    chapters: book.chapters,
    includes: book.includes,
    status: book.status,
    sortOrder: book.sortOrder,
    gumroadUrl: book.gumroadUrl,
    seoTitle: book.seoTitle,
    seoDescription: book.seoDescription,
    focusKeyword: book.focusKeyword,
  };
}

export function validateBookInput(input: BookInput): {
  value: BookInput;
  errors: BookErrors;
} {
  const result = bookSchema.safeParse(input);
  if (result.success) {
    return { value: result.data as BookInput, errors: {} };
  }

  const errors: BookErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (key in input && !(key in errors)) {
      errors[key as keyof BookInput] = issue.message;
    } else {
      errors.form ??= issue.message;
    }
  }
  return { value: input, errors };
}
