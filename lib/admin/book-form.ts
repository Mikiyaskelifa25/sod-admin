import { bookToInput, type BookErrors, type BookInput } from "./book-validation";

export interface BookFormState {
  error?: string;
  errors?: BookErrors;
  values?: BookInput;
}

export function initialBookInput(): BookInput {
  return bookToInput({
    id: "",
    title: "",
    subtitle: "",
    price: 0,
    format: "PDF + EPUB, print-friendly",
    size: "≈ 90 pages",
    icon: "leaf",
    featured: false,
    calculatorIds: [],
    chapters: [],
    includes: [],
    status: "draft",
    sortOrder: 0,
    createdAt: "",
    updatedAt: "",
  });
}
