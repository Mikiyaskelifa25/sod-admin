import type { MetadataRoute } from "next";
import { getPublicCatalog } from "@/lib/public-catalog";
import { IS_PLACEHOLDER_SITE_URL, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_PLACEHOLDER_SITE_URL) return [];

  const lastModified = new Date();
  const { books } = await getPublicCatalog();

  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/pricing`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    ...books.map((book) => ({
      url: `${SITE_URL}/books/${book.id}`,
      lastModified: book.updatedAt ? new Date(book.updatedAt) : lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
