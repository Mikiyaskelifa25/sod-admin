"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  CreditCard,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { buyUrlFor, gumroadLink, isGumroadReady } from "@/lib/checkout";
import {
  deleteBookAction,
  moveBookAction,
  setBookStatusAction,
} from "@/app/admin/(dashboard)/books/actions";
import { fmtUSD } from "@/lib/format";
import type { AdminBook, AuditEntry } from "@/lib/admin/store";

function statusClass(status: AdminBook["status"]): string {
  if (status === "published") return "bg-lawn-50 text-lawn-800 border-lawn-100";
  if (status === "draft") return "bg-amber-50 text-amber-800 border-amber-100";
  return "bg-slate-100 text-slate-600 border-slate-200";
}

function CheckoutLink({
  book,
  fallbackUrl,
}: {
  book: AdminBook;
  fallbackUrl: string;
}) {
  const ownLink = isGumroadReady(book.gumroadUrl);
  const ready = ownLink || isGumroadReady(fallbackUrl);
  if (!ready) return <span className="text-[0.76rem] text-ink-faint">Not set</span>;
  return (
    <a
      href={buyUrlFor(book.gumroadUrl, fallbackUrl)}
      target="_blank"
      rel="noopener noreferrer"
      title={ownLink ? book.gumroadUrl : fallbackUrl}
      className="inline-flex items-center gap-1 rounded-md border border-lawn-100 bg-lawn-50 px-1.5 py-1 text-[0.68rem] font-bold uppercase text-lawn-800 no-underline hover:border-lawn-600"
    >
      <ExternalLink className="size-3" />
      {ownLink ? "Book link" : "Fallback"}
    </a>
  );
}

export function BooksTable({
  books,
  audit,
  gumroadUrl = "",
  loadError = false,
}: {
  books: AdminBook[];
  audit: AuditEntry[];
  gumroadUrl?: string;
  loadError?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const published = books.filter((book) => book.status === "published").length;
  const drafts = books.filter((book) => book.status === "draft").length;
  const linked = books.filter(
    (book) => isGumroadReady(book.gumroadUrl) || isGumroadReady(gumroadUrl),
  ).length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesStatus = status === "all" || book.status === status;
      const matchesQuery =
        !needle ||
        book.title.toLowerCase().includes(needle) ||
        book.id.toLowerCase().includes(needle);
      return matchesStatus && matchesQuery;
    });
  }, [books, query, status]);

  return (
    <div className="grid gap-6">
      <section className="relative overflow-hidden rounded-[22px] border border-lawn-900/10 bg-[linear-gradient(115deg,#173324_0%,#245333_55%,#33784a_100%)] px-6 py-7 text-white shadow-[0_20px_50px_rgba(23,51,36,0.18)] sm:px-8 sm:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-24 size-80 rounded-full bg-white/5 blur-2xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="m-0 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-lawn-200">
              Catalog manager
            </p>
            <h1 className="mt-2 font-serif text-[clamp(1.9rem,4vw,2.7rem)] font-semibold leading-tight tracking-tight">
              Your book library
            </h1>
            <p className="m-0 mt-2 text-[0.92rem] leading-relaxed text-white/65">
              Create a book, add its Gumroad product link, then publish it from one place. Book
              files stay on Gumroad; only the catalog lives in Postgres.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <a
              href={gumroadLink(gumroadUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-[0.88rem] font-bold text-white no-underline transition-colors hover:bg-white/20"
            >
              <CreditCard className="size-4" />
              Gumroad checkout
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-[0.88rem] font-bold text-white no-underline transition-colors hover:bg-white/20"
            >
              <ExternalLink className="size-4" />
              View storefront
            </Link>
            <Link
              href="/admin/books/new"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-[0.88rem] font-bold text-lawn-900 no-underline shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <Plus className="size-4" />
              New book
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total books", value: books.length, note: "Records in catalog" },
          { label: "Published", value: published, note: "Visible to the site" },
          { label: "Drafts", value: drafts, note: "Still being prepared" },
          { label: "Gumroad links", value: linked, note: "Books ready to sell" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-line bg-white p-4 shadow-[0_2px_10px_rgba(30,41,33,0.04)]"
          >
            <p className="m-0 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink-faint">
              {stat.label}
            </p>
            <p className="m-0 mt-2 font-serif text-[1.9rem] font-bold leading-none tabular-nums text-ink">
              {stat.value}
            </p>
            <p className="m-0 mt-2 text-[0.76rem] text-ink-faint">{stat.note}</p>
          </div>
        ))}
      </section>

      {loadError ? (
        <p className="rounded-xl border border-danger/20 bg-danger-bg px-4 py-3 text-[0.84rem] font-semibold text-danger">
          The book catalog could not be loaded. Check the database connection, then reload this
          page.
        </p>
      ) : null}

      {!isGumroadReady(gumroadUrl) ? (
        <p className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-[0.84rem] leading-relaxed text-amber-900">
          No fallback Gumroad link is configured. Add one per book in the editor, or set a fallback
          on the{" "}
          <Link href="/admin/settings" className="font-semibold underline">
            Settings page
          </Link>
          .
        </p>
      ) : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_2px_14px_rgba(30,41,33,0.05)]">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
            <div className="relative w-full min-w-0 flex-1 sm:min-w-[14rem]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by title or id…"
                aria-label="Search books"
                className="h-10 w-full rounded-xl border border-linestrong bg-paper pl-9 pr-3 text-[0.86rem] outline-none focus:border-lawn-600 focus:ring-2 focus:ring-lawn-100"
              />
            </div>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="Filter by status"
              className="h-10 rounded-xl border border-linestrong bg-white px-3 text-[0.84rem] font-semibold text-ink-soft outline-none focus:border-lawn-600 focus:ring-2 focus:ring-lawn-100"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <span className="ml-auto text-[0.76rem] font-semibold text-ink-faint">
              {visible.length} shown
            </span>
          </div>

          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-lawn-50/40 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-ink-faint">
                  <th className="px-5 py-3">Book</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Checkout</th>
                  <th className="px-3 py-3">Order</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((book) => (
                  <tr key={book.id} className="border-b border-line last:border-b-0 hover:bg-paper/60">
                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/books/${book.id}/edit`}
                        className="font-semibold text-ink no-underline hover:text-lawn-800 hover:underline"
                      >
                        {book.title}
                      </Link>
                      <p className="m-0 mt-0.5 font-mono text-[0.7rem] text-ink-faint">{book.id}</p>
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2 py-1 text-[0.7rem] font-bold capitalize ${statusClass(book.status)}`}
                      >
                        {book.status}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-[0.86rem] font-semibold tabular-nums text-ink">
                      {fmtUSD(book.price)}
                    </td>
                    <td className="px-3 py-4">
                      <CheckoutLink book={book} fallbackUrl={gumroadUrl} />
                    </td>
                    <td className="px-3 py-4 text-[0.82rem] tabular-nums text-ink-faint">
                      {book.sortOrder + 1}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <ConfirmForm action={moveBookAction} id={book.id} direction={-1} className="iconBtn">
                          <ArrowUp className="size-3.5" />
                          <span className="sr-only">Move up</span>
                        </ConfirmForm>
                        <ConfirmForm action={moveBookAction} id={book.id} direction={1} className="iconBtn">
                          <ArrowDown className="size-3.5" />
                          <span className="sr-only">Move down</span>
                        </ConfirmForm>
                        <Link href={`/admin/books/${book.id}/edit`} className="iconBtn" aria-label={`Edit ${book.title}`}>
                          <Pencil className="size-3.5" />
                        </Link>
                        {book.status !== "published" ? (
                          <ConfirmForm action={setBookStatusAction} id={book.id} status="published" className="iconBtn">
                            <Check className="size-3.5" />
                            <span className="sr-only">Publish</span>
                          </ConfirmForm>
                        ) : null}
                        {book.status !== "archived" ? (
                          <ConfirmForm action={setBookStatusAction} id={book.id} status="archived" message={`Archive ${book.title}?`} className="iconBtn">
                            <Archive className="size-3.5" />
                            <span className="sr-only">Archive</span>
                          </ConfirmForm>
                        ) : (
                          <ConfirmForm action={setBookStatusAction} id={book.id} status="draft" className="iconBtn">
                            <RotateCcw className="size-3.5" />
                            <span className="sr-only">Restore to draft</span>
                          </ConfirmForm>
                        )}
                        <ConfirmForm action={deleteBookAction} id={book.id} message={`Delete ${book.title} permanently?`} className="iconBtn danger">
                          <Trash2 className="size-3.5" />
                          <span className="sr-only">Delete</span>
                        </ConfirmForm>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 p-4 lg:hidden">
            {visible.map((book) => (
              <div key={book.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="m-0 font-semibold text-ink">{book.title}</p>
                    <p className="m-0 mt-0.5 font-mono text-[0.7rem] text-ink-faint">{book.id}</p>
                  </div>
                  <span className={`rounded-full border px-2 py-1 text-[0.68rem] font-bold capitalize ${statusClass(book.status)}`}>
                    {book.status}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-[0.86rem] font-semibold tabular-nums">{fmtUSD(book.price)}</span>
                  <CheckoutLink book={book} fallbackUrl={gumroadUrl} />
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Link href={`/admin/books/${book.id}/edit`} className="smallBtn">
                    Edit
                  </Link>
                  <ConfirmForm action={moveBookAction} id={book.id} direction={-1} className="smallBtn">
                    <ArrowUp className="size-3.5" />
                    Up
                  </ConfirmForm>
                  <ConfirmForm action={moveBookAction} id={book.id} direction={1} className="smallBtn">
                    <ArrowDown className="size-3.5" />
                    Down
                  </ConfirmForm>
                  {book.status !== "published" ? (
                    <ConfirmForm action={setBookStatusAction} id={book.id} status="published" className="smallBtn">
                      <Check className="size-3.5" />
                      Publish
                    </ConfirmForm>
                  ) : null}
                  {book.status !== "archived" ? (
                    <ConfirmForm action={setBookStatusAction} id={book.id} status="archived" message={`Archive ${book.title}?`} className="smallBtn">
                      <Archive className="size-3.5" />
                      Archive
                    </ConfirmForm>
                  ) : (
                    <ConfirmForm action={setBookStatusAction} id={book.id} status="draft" className="smallBtn">
                      <RotateCcw className="size-3.5" />
                      Restore
                    </ConfirmForm>
                  )}
                  <ConfirmForm action={deleteBookAction} id={book.id} message={`Delete ${book.title} permanently?`} className="smallBtn danger">
                    <Trash2 className="size-3.5" />
                    Delete
                  </ConfirmForm>
                </div>
              </div>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="px-5 py-10 text-center text-[0.88rem] text-ink-faint">
              No books match this filter.
            </p>
          ) : null}
        </section>

        <aside className="rounded-2xl border border-line bg-white p-5 shadow-[0_2px_14px_rgba(30,41,33,0.05)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="m-0 font-serif text-[1.05rem] font-semibold text-ink">Recent activity</h2>
            <span className="rounded-full bg-lawn-50 px-2 py-1 text-[0.68rem] font-bold text-lawn-800">
              Recent
            </span>
          </div>
          <div className="mt-4 grid gap-3">
            {audit.map((entry) => (
              <div key={entry.id} className="rounded-xl border border-line bg-paper/60 p-3">
                <p className="m-0 text-[0.8rem] font-semibold text-ink">
                  {entry.action.replace(":", " ")}
                </p>
                <p className="m-0 mt-1 break-all font-mono text-[0.68rem] text-ink-faint">
                  {entry.bookId}
                </p>
                <p className="m-0 mt-1 text-[0.68rem] text-ink-faint">
                  {entry.adminEmail} · {entry.createdAt.slice(0, 16).replace("T", " ")} UTC
                </p>
              </div>
            ))}
            {audit.length === 0 ? (
              <p className="text-[0.82rem] text-ink-faint">No changes logged yet.</p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
