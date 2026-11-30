import type { AdminBook } from "@/lib/admin/store";
import { buyUrlFor, isGumroadReady } from "@/lib/checkout";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export function bookSeoTitle(book: AdminBook): string {
  const title = book.seoTitle?.trim() || book.title;
  const suffix = ` | ${SITE_NAME}`;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

export function bookSeoDescription(book: AdminBook): string {
  return book.seoDescription?.trim() || book.subtitle;
}

export function bookProductSchema(book: AdminBook, fallbackUrl: string) {
  const checkoutUrl = book.gumroadUrl || fallbackUrl;
  const ready = isGumroadReady(checkoutUrl);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: book.title,
    description: bookSeoDescription(book),
    sku: book.id,
    url: `${SITE_URL}/books/${book.id}`,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: ready
      ? {
          "@type": "Offer",
          price: book.price,
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
          url: buyUrlFor(book.gumroadUrl, fallbackUrl),
        }
      : undefined,
  };
}
