// Structured-data builders. Every URL here resolves against lib/site.ts,
// so switching SITE_URL updates canonical, Open Graph, and JSON-LD together.

import { SOD_CALCULATOR_URL, SITE_URL } from "./site";
import { faqs } from "./faqs";

export function breadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Toolbox",
        item: `${SITE_URL}/toolbox`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Lawn & Landscape",
        item: `${SITE_URL}/toolbox/lawn-landscape`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Sod Calculator",
        item: SOD_CALCULATOR_URL,
      },
    ],
  };
}

export function webApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Sod Calculator",
    url: SOD_CALCULATOR_URL,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (web browser)",
    isAccessibleForFree: true,
    description:
      "Free sod calculator that estimates how much sod you need in square feet, how many pallets to order, and material plus professional installation costs, including a waste allowance.",
    browserRequirements: "Requires JavaScript enabled for calculations.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

/** JSON.stringify with < escaped, so JSON-LD can never break out of the script tag. */
export function renderJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/* ------------------------------------------------------------------ */
/* Generic builders used by the wider calculator platform              */
/* ------------------------------------------------------------------ */

export interface BreadcrumbItem {
  name: string;
  item?: string; // absolute URL; omit for the current page
}

export function breadcrumbJsonLdFor(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: entry.name,
      ...(entry.item ? { item: entry.item } : {}),
    })),
  };
}

export function webApplicationJsonLdFor(opts: {
  name: string;
  url: string;
  description: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    url: opts.url,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (web browser)",
    isAccessibleForFree: true,
    description: opts.description,
    browserRequirements: "Requires JavaScript enabled for calculations.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function faqJsonLdFor(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}
