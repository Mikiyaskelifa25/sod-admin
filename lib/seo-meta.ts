import type { Metadata } from "next";
import { SITE_NAME } from "./site";

/** Consistent, unique per-page SEO metadata for every calculator route. */
export function calcMetadata(opts: {
  title: string;
  description: string;
  path: string;
  ogDescription?: string;
}): Metadata {
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    robots: {
      index: true,
      follow: true,
      googleBot: { "max-snippet": -1, "max-image-preview": "large" },
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: opts.path,
      title: opts.title,
      description: opts.ogDescription ?? opts.description,
    },
    twitter: {
      card: "summary",
      title: opts.title,
      description: opts.ogDescription ?? opts.description,
    },
  };
}
