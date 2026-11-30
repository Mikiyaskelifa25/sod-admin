import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { iconFor } from "@/components/icon-map";
import { bookProductSchema, bookSeoDescription, bookSeoTitle } from "@/lib/book-seo";
import { buyUrlFor, isGumroadReady } from "@/lib/checkout";
import { fmtUSD } from "@/lib/format";
import { renderJsonLd } from "@/lib/jsonld";
import { getGumroadFallback, getPublicBook } from "@/lib/public-catalog";
import { calcMetadata } from "@/lib/seo-meta";
import { SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function decodedId(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const book = await getPublicBook(decodedId(id));
  if (!book) return { title: "Book not found" };

  return calcMetadata({
    title: bookSeoTitle(book),
    description: bookSeoDescription(book),
    path: `/books/${book.id}`,
  });
}

export default async function BookDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [book, fallbackUrl] = await Promise.all([
    getPublicBook(decodedId(id)),
    getGumroadFallback(),
  ]);
  if (!book) notFound();

  const Icon = iconFor(book.icon);
  const ready = isGumroadReady(book.gumroadUrl || fallbackUrl);

  return (
    <div className="min-h-screen bg-paper">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: renderJsonLd(bookProductSchema(book, fallbackUrl)) }}
      />
      <header className="border-b border-line bg-white/80">
        <div className="mx-auto flex max-w-[70rem] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-7">
          <Link
            href="/"
            className="flex items-center gap-2 font-serif text-[1.05rem] font-semibold text-ink no-underline"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-lawn-800 text-[0.85rem] font-bold text-white">
              G
            </span>
            {SITE_NAME}
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-linestrong bg-white px-3.5 py-2 text-[0.82rem] font-semibold text-ink-soft no-underline hover:border-lawn-600 hover:text-lawn-800"
          >
            <ArrowLeft className="size-4" />
            All books
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-[70rem] px-4 py-10 sm:px-7 sm:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section>
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid size-14 place-items-center rounded-2xl bg-lawn-50 text-lawn-800">
                <Icon className="size-7" />
              </span>
              {book.featured ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-lawn-800 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-white">
                  <Sparkles className="size-3" />
                  Best value
                </span>
              ) : null}
            </div>
            <h1 className="mt-6 font-serif text-[clamp(2rem,4vw,3rem)] font-semibold leading-tight tracking-tight text-ink break-words">
              {book.title}
            </h1>
            <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-soft break-words">
              {book.subtitle}
            </p>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              {book.chapters.length > 0 ? (
                <div>
                  <h2 className="m-0 font-serif text-[1.2rem] font-semibold text-ink">
                    What you will learn
                  </h2>
                  <ul className="mb-0 mt-4 grid gap-3 text-[0.88rem] leading-relaxed text-ink-soft">
                    {book.chapters.map((chapter) => (
                      <li key={chapter} className="flex items-start gap-2 break-words">
                        <Check className="mt-0.5 size-4 shrink-0 text-lawn-600" />
                        {chapter}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {book.includes.length > 0 ? (
                <div>
                  <h2 className="m-0 font-serif text-[1.2rem] font-semibold text-ink">
                    What is included
                  </h2>
                  <ul className="mb-0 mt-4 grid gap-3 text-[0.88rem] leading-relaxed text-ink-soft">
                    {book.includes.map((item) => (
                      <li key={item} className="flex items-start gap-2 break-words">
                        <Check className="mt-0.5 size-4 shrink-0 text-lawn-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>

          <aside className="rounded-2xl border border-line bg-white p-6 shadow-[0_6px_24px_rgba(30,41,33,0.05)] lg:sticky lg:top-6">
            <p className="m-0 font-serif text-[2.1rem] font-bold leading-none tabular-nums text-ink">
              {fmtUSD(book.price)}
            </p>
            {book.compareAt !== undefined ? (
              <p className="m-0 mt-1 text-[0.9rem] text-ink-faint line-through">
                {fmtUSD(book.compareAt)}
              </p>
            ) : null}
            <dl className="m-0 mt-5 grid gap-3 border-t border-line pt-5 text-[0.82rem]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-faint">Format</dt>
                <dd className="m-0 text-right font-semibold text-ink">{book.format}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-faint">Size</dt>
                <dd className="m-0 text-right font-semibold text-ink">{book.size}</dd>
              </div>
            </dl>
            {ready ? (
              <a
                href={buyUrlFor(book.gumroadUrl, fallbackUrl)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lawn-700 px-5 py-3 text-[0.9rem] font-bold text-white no-underline shadow-lg shadow-lawn-900/15 transition hover:bg-lawn-900"
              >
                Buy now
                <ArrowRight className="size-4" />
              </a>
            ) : (
              <p className="mt-6 rounded-xl border border-linestrong px-4 py-3 text-center text-[0.82rem] font-semibold text-ink-faint">
                Buy link coming soon
              </p>
            )}
            <p className="m-0 mt-4 text-[0.76rem] leading-relaxed text-ink-faint">
              Payments and downloads are handled by Gumroad. This site never stores or serves the
              book files.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
