"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="grid max-w-[36rem] gap-4 rounded-[18px] border border-danger/20 bg-white p-6 shadow-sm">
      <span className="grid size-10 place-items-center rounded-xl bg-danger-bg text-danger">
        <AlertTriangle className="size-5" />
      </span>
      <div>
        <h2 className="m-0 font-serif text-[1.35rem] font-semibold text-ink">
          Something went wrong
        </h2>
        <p className="m-0 mt-1 text-[0.88rem] leading-relaxed text-ink-soft">
          This page could not be loaded. Check the database connection and try again.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-lawn-700 px-4 py-2.5 text-[0.84rem] font-bold text-white"
        >
          Try again
        </button>
        <Link
          href="/admin/books"
          className="rounded-xl border border-linestrong px-4 py-2.5 text-[0.84rem] font-semibold text-ink-soft no-underline"
        >
          Back to books
        </Link>
      </div>
    </section>
  );
}
