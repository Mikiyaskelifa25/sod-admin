import { BookCatalog } from "@/components/book-catalog";
import { getPublicCatalog } from "@/lib/public-catalog";
import { calcMetadata } from "@/lib/seo-meta";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = calcMetadata({
  title: "Pricing",
  description:
    "Prices for the lawn, garden, and hardscape guide books. Checkout is handled by Gumroad.",
  path: "/pricing",
});

export default async function PricingPage() {
  const { books, fallbackUrl } = await getPublicCatalog();
  return <BookCatalog books={books} fallbackUrl={fallbackUrl} basePath="/pricing" />;
}
