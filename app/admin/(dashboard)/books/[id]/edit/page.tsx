import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { BookEditor } from "@/components/admin/book-editor";
import { bookToInput } from "@/lib/admin/book-validation";
import { getBook, listBooks } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  let id = rawId;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    id = rawId;
  }
  const [book, books] = await Promise.all([getBook(id), listBooks()]);
  if (!book) notFound();
  const catalog = books
    .filter((item) => item.id !== id)
    .map((item) => ({ id: item.id, price: item.price, status: item.status }));

  return (
    <div className="grid gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-lawn-700">
            Catalog / Edit
          </p>
          <h1 className="mt-2 flex items-center gap-2 font-serif text-[clamp(1.7rem,4vw,2.25rem)] font-semibold tracking-tight text-ink">
            <Pencil className="size-5 text-lawn-700" />
            Edit {book.title}
          </h1>
          <p className="m-0 mt-1 text-[0.84rem] text-ink-faint">
            Last updated {new Date(book.updatedAt).toLocaleString()}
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
      <BookEditor mode="edit" initial={bookToInput(book)} catalog={catalog} />
    </div>
  );
}
