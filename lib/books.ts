// Guide-book catalog for the pricing page. Plain data — editable product
// specs (prices, formats, contents) belong to the site owner and are easy to
// change here without touching the page markup.

import type { CalculatorMeta } from "@/lib/calculators/registry";

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  price: number; // USD
  compareAt?: number; // shown struck through when bundled savings apply
  format: string;
  size: string;
  icon: string;
  featured?: boolean;
  gumroadUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  focusKeyword?: string;
  calculatorIds: string[];
  chapters: string[];
  includes: string[];
}

export const BOOKS: Book[] = [
  {
    id: "lawn-math-handbook",
    title: "The Lawn Math Handbook",
    subtitle: "Sod, seed, fertilizer, and watering — planned with real numbers",
    price: 19,
    format: "PDF + EPUB, print-friendly",
    size: "≈ 90 pages, 4 calculator walk-throughs",
    icon: "leaf",
    calculatorIds: ["sod", "grass-seed", "fertilizer", "irrigation"],
    chapters: [
      "Measuring your lawn once, using it everywhere",
      "Sod vs seed: a full cost walkthrough",
      "Seeding rates by species, decoded from the bag",
      "Fertilizer bag math and spreader calibration",
      "Water budgets: gallons, inches, and your bill",
    ],
    includes: [
      "Step-by-step worked examples for every calculator",
      "Printable lawn measurement worksheet",
      "Season-by-season lawn care checklist",
      "Rate tables you can photocopy for the shed",
    ],
  },
  {
    id: "garden-soil-guide",
    title: "The Garden & Soil Planning Guide",
    subtitle: "Mulch, topsoil, compost, and raised beds done right",
    price: 19,
    format: "PDF + EPUB, print-friendly",
    size: "≈ 85 pages, 4 calculator walk-throughs",
    icon: "soil",
    calculatorIds: ["mulch", "topsoil", "compost", "raised-bed-soil"],
    chapters: [
      "Bed-by-bed measuring for irregular gardens",
      "Mulch depth rules and the bag-vs-bulk crossover",
      "Topsoil, settling, and why orders run short",
      "Compost application rates that plants actually like",
      "Raised bed mixes: 60/30/10 and custom blends",
    ],
    includes: [
      "Worked examples matching every calculator",
      "Raised bed fill worksheet (per-bed quantity grid)",
      "Bulk delivery questions to ask suppliers",
      "Seasonal soil-improvement planner",
    ],
  },
  {
    id: "hardscape-build-workbook",
    title: "The Hardscape & Outdoor Build Workbook",
    subtitle: "Gravel, pavers, concrete, fences, and decks — material math",
    price: 24,
    format: "PDF + EPUB, print-friendly",
    size: "≈ 110 pages, 5 calculator walk-throughs",
    icon: "cube",
    calculatorIds: ["gravel", "paver", "concrete", "fence", "deck-board"],
    chapters: [
      "Gravel surfaces: depth, tonnage, and compaction losses",
      "Paver counts by pattern (and why orders run short)",
      "Concrete: slabs, footings, columns, post holes",
      "Fence takeoffs: posts, rails, pickets, gates",
      "Deck boards, joists, and fastener counts",
    ],
    includes: [
      "Worked examples matching every calculator",
      "Printable material takeoff sheets",
      "Waste-allowance cheat sheet by project type",
      "Supplier quote-comparison worksheet",
    ],
  },
  {
    id: "complete-bundle",
    title: "The Complete Yard Math Bundle",
    subtitle: "All three books, plus the project planning system",
    price: 39,
    compareAt: 62,
    format: "PDF + EPUB, print-friendly",
    size: "≈ 285 pages, all 13 calculators covered",
    icon: "layers",
    featured: true,
    calculatorIds: [
      "sod", "grass-seed", "fertilizer", "irrigation", "mulch", "topsoil",
      "compost", "raised-bed-soil", "gravel", "paver", "concrete", "fence", "deck-board",
    ],
    chapters: [
      "Everything in the three books above",
      "The project shopping-list system, end to end",
      "Planning a full-year yard improvement plan",
      "Combining calculator estimates without double-buying",
    ],
    includes: [
      "All three books in one download",
      "Printable project shopping-list templates",
      "The complete measurement worksheet pack",
      "Free lifetime updates to new editions",
    ],
  },
];

export function bookById(id: string): Book | undefined {
  return BOOKS.find((b) => b.id === id);
}

export function calculatorsForBook(
  ids: string[],
  all: CalculatorMeta[],
): CalculatorMeta[] {
  return ids
    .map((id) => all.find((c) => c.id === id))
    .filter((c): c is CalculatorMeta => Boolean(c));
}

export function bundleSavings(): number {
  const bundle = bookById("complete-bundle");
  if (!bundle) return 0;
  const singles = BOOKS.filter((b) => b.id !== "complete-bundle").reduce(
    (sum, b) => sum + b.price,
    0,
  );
  return singles - bundle.price;
}
