import Link from "next/link";
import { ArrowRight, Check, LayoutDashboard, Sparkles } from "lucide-react";
import { iconFor } from "@/components/icon-map";
import { buyUrlFor, isGumroadReady } from "@/lib/checkout";
import { fmtUSD } from "@/lib/format";
import { renderJsonLd } from "@/lib/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { AdminBook } from "@/lib/admin/store";

export function BookCatalog({
  books,
  fallbackUrl = "",
  basePath = "/pricing",
}: {
  books: AdminBook[];
  fallbackUrl?: string;
  basePath?: string;
}) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} guide books`,
    url: `${SITE_URL}${basePath}`,
    itemListElement: books.map((book, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Book",
        name: book.title,
        description: book.subtitle,
        url: `${SITE_URL}/books/${book.id}`,
        offers: isGumroadReady(book.gumroadUrl || fallbackUrl)
          ? {
              "@type": "Offer",
              price: book.price,
              priceCurrency: "USD",
              url: buyUrlFor(book.gumroadUrl, fallbackUrl),
            }
          : undefined,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-paper">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: renderJsonLd(structuredData) }}
      />
      <header className="border-b border-line bg-white/80">
        <div className="mx-auto flex max-w-[70rem] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-7">
          <Link href="/" className="flex items-center gap-2 font-serif text-[1.05rem] font-semibold text-ink no-underline">
            <span className="grid size-8 place-items-center rounded-lg bg-lawn-800 text-[0.85rem] font-bold text-white">
              G
            </span>
            {SITE_NAME}
          </Link>
          <Link
            href="/admin/books"
            className="inline-flex items-center gap-2 rounded-xl border border-linestrong bg-white px-3.5 py-2 text-[0.82rem] font-semibold text-ink-soft no-underline transition hover:border-lawn-600 hover:text-lawn-800"
          >
            <LayoutDashboard className="size-4" />
            Admin dashboard
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-[70rem] px-4 py-12 sm:px-7 sm:py-16">
        <section className="max-w-3xl">
          <p className="m-0 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-lawn-700">
            Field guides
          </p>
          <h1 className="mt-3 font-serif text-[clamp(2.1rem,5vw,3.3rem)] font-semibold leading-tight tracking-tight text-ink break-words">
            Yard math, without the guesswork
          </h1>
          <p className="mt-4 text-[1rem] leading-relaxed text-ink-soft">
            Practical guide books for sod, soil, and outdoor builds. Pick the book you need, then
            complete your purchase securely on Gumroad.
          </p>
        </section>

        {books.length === 0 ? (
          <p className="mt-12 rounded-2xl border border-line bg-white p-8 text-center text-ink-soft">
            No books are published yet. Check back soon.
          </p>
        ) : (
          <section className="mt-12 grid gap-5 md:grid-cols-2">
            {books.map((book) => {
              const Icon = iconFor(book.icon);
              const ready = isGumroadReady(book.gumroadUrl || fallbackUrl);
              return (
                <article
                  key={book.id}
                  id={book.id}
                  className={`flex flex-col rounded-[20px] border bg-white p-6 shadow-[0_6px_24px_rgba(30,41,33,0.05)] ${
                    book.featured ? "border-lawn-600" : "border-line"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="grid size-12 place-items-center rounded-xl bg-lawn-50 text-lawn-800">
                      <Icon className="size-6" />
                    </span>
                    {book.featured ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-lawn-800 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-white">
                        <Sparkles className="size-3" />
                        Best value
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mb-0 mt-5 font-serif text-[1.5rem] font-semibold leading-snug text-ink break-words">
                    <Link
                      href={`/books/${book.id}`}
                      className="text-ink no-underline hover:text-lawn-800 hover:underline"
                    >
                      {book.title}
                    </Link>
                  </h2>
                  <p className="mb-0 mt-2 text-[0.88rem] leading-relaxed text-ink-soft break-words">
                    {book.subtitle}
                  </p>
                  <p className="mb-0 mt-4 text-[0.76rem] text-ink-faint">
                    {book.format} · {book.size}
                  </p>
                  {book.chapters.length > 0 ? (
                    <ul className="mb-0 mt-5 grid gap-2 text-[0.82rem] text-ink-soft">
                      {book.chapters.slice(0, 4).map((chapter) => (
                        <li key={chapter} className="flex items-start gap-2 break-words">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-lawn-600" />
                          {chapter}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <Link
                    href={`/books/${book.id}`}
                    className="mt-5 inline-flex w-fit items-center gap-1.5 text-[0.82rem] font-semibold text-lawn-800 no-underline hover:underline"
                  >
                    View book details
                    <ArrowRight className="size-3.5" />
                  </Link>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
                    <div>
                      <p className="m-0 font-serif text-[1.9rem] font-bold leading-none tabular-nums text-ink">
                        {fmtUSD(book.price)}
                      </p>
                      {book.compareAt !== undefined ? (
                        <p className="m-0 mt-1 text-[0.78rem] text-ink-faint line-through">
                          {fmtUSD(book.compareAt)}
                        </p>
                      ) : null}
                    </div>
                    {ready ? (
                      <a
                        href={buyUrlFor(book.gumroadUrl, fallbackUrl)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lawn-700 px-5 py-3 text-[0.88rem] font-bold text-white no-underline shadow-lg shadow-lawn-900/15 transition hover:bg-lawn-900 sm:w-auto"
                      >
                        Buy now
                        <ArrowRight className="size-4" />
                      </a>
                    ) : (
                      <span className="rounded-xl border border-linestrong px-4 py-3 text-[0.82rem] font-semibold text-ink-faint">
                        Buy link coming soon
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        <p className="mt-10 text-[0.8rem] leading-relaxed text-ink-faint">
          Payments and downloads are handled by Gumroad. This site never stores or serves the book
          files.
        </p>
      </main>
    </div>
  );
}
