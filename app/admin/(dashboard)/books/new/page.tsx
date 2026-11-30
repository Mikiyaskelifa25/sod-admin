import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { BookEditor } from "@/components/admin/book-editor";
import { initialBookInput } from "@/lib/admin/book-form";
import { listBooks } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function NewBookPage() {
  const books = await listBooks();
  const catalog = books.map((book) => ({
    id: book.id,
    price: book.price,
    status: book.status,
  }));

  return (
    <div className="grid gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-lawn-700">
            Catalog / New
          </p>
          <h1 className="mt-2 flex items-center gap-2 font-serif text-[clamp(1.7rem,4vw,2.25rem)] font-semibold tracking-tight text-ink">
            <Plus className="size-6 text-lawn-700" />
            Add a book
          </h1>
          <p className="m-0 mt-1 text-[0.88rem] text-ink-soft">
            Fill in the details, add the Gumroad link, then save.
          </p>
        </div>
        <Link
          href="/admin/books"
          className="inline-flex items-center gap-2 rounded-xl border border-linestrong bg-white px-3.5 py-2.5 text-[0.82rem] font-semibold text-ink-soft no-underline hover:border-lawn-600 hover:text-lawn-800"
        >
          <ArrowLeft className="size-4" />
          Back to books
        </Link>
      </section>
      <BookEditor mode="create" initial={initialBookInput()} catalog={catalog} />
    </div>
  );
}
