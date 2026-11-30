import { redirect } from "next/navigation";
import { BookCatalog } from "@/components/book-catalog";
import { getAdminSession } from "@/lib/admin/session";
import { getPublicCatalog } from "@/lib/public-catalog";
import { calcMetadata } from "@/lib/seo-meta";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = calcMetadata({
  title: "Guide books",
  description:
    "Practical lawn, garden, and hardscape guide books. Buy securely through Gumroad.",
  path: "/",
});

export default async function HomePage() {
  if (await getAdminSession()) redirect("/admin/books");

  const { books, fallbackUrl } = await getPublicCatalog();
  return <BookCatalog books={books} fallbackUrl={fallbackUrl} basePath="/" />;
}
