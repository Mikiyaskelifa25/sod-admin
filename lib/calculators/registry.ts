// Platform registry: every calculator + category. Plain data only, so it can
// be imported by both server components (pages, sitemap) and client
// components (project summary) without crossing the RSC boundary unsafely.

export interface CalculatorMeta {
  id: string;
  name: string;
  path: string;
  category: string;
  icon: string;
  tagline: string;
  blurb: string;
  /** Legacy tools live at their original URL (e.g. the existing sod calculator). */
  legacy?: boolean;
}

export interface CategoryMeta {
  slug: string;
  name: string;
  icon: string;
  tagline: string;
  intro: string[];
  /** Suggested reading paths that cross-link categories. */
  guides: { label: string; href: string; description: string }[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: "lawn-and-grass",
    name: "Lawn & Grass",
    icon: "sprout",
    tagline: "Plant, seed, feed, and water a better lawn",
    intro: [
      "A good lawn is a sequence of decisions, and each one has a quantity hiding behind it: how much sod or seed to order, how much nitrogen a bag actually delivers, and how much water a sprinkler zone really puts down. The calculators in this category handle those numbers for you, with editable rates so you can match the products and recommendations local to you.",
      "Start with the tool that matches your current project, then follow the links between them — sod, seed, fertilizer, and irrigation all lean on the same lawn measurements, so one accurate area measurement feeds every estimate.",
    ],
    guides: [
      { label: "Garden & Soil calculators", href: "/calculators/garden-and-soil", description: "Topsoil and compost are the usual prerequisites before any lawn project." },
      { label: "Irrigation & Water calculators", href: "/calculators/irrigation", description: "Turn your lawn’s size into a watering schedule and a water-bill estimate." },
    ],
  },
  {
    slug: "garden-and-soil",
    name: "Garden & Soil",
    icon: "soil",
    tagline: "Mulch, soil, compost, and raised bed volumes",
    intro: [
      "Soil projects live and die by volume: how deep, how many cubic yards, how many bags, and whether bulk delivery beats hauling bags from the store. These four calculators cover the most common soil questions — mulching beds, adding topsoil, refreshing with compost, and filling raised beds with a proper soil mix.",
      "Every tool shows the math in cubic feet and cubic yards (or metric equivalents), converts to bag counts for the store, and estimates weight so you know what a delivery actually involves. Depths are editable because your plants, not a calculator, set the right number.",
    ],
    guides: [
      { label: "Lawn & Grass calculators", href: "/calculators/lawn-and-grass", description: "Seeding and fertilizing usually follow soil preparation." },
      { label: "Hardscaping calculators", href: "/calculators/hardscaping", description: "Gravel and pavers for the paths and patios around your beds." },
    ],
  },
  {
    slug: "hardscaping",
    name: "Hardscaping",
    icon: "pebbles",
    tagline: "Gravel surfaces and paver patios",
    intro: [
      "Hardscaping is the heaviest part of most yard budgets — tons of aggregate, hundreds of pavers, and a compacted base that everything rests on. These calculators size the material quantities, convert them to the units suppliers actually quote (cubic yards, tons, pieces), and include the cutting waste that first-time builders forget.",
      "Gravel and pavers go hand in hand: gravel is the base under a patio and the surface of a path in its own right. Run both tools to compare what each approach costs for the same footprint.",
    ],
    guides: [
      { label: "Outdoor Construction calculators", href: "/calculators/construction", description: "Concrete, fences, and decks for the structures around your patio." },
      { label: "Garden & Soil calculators", href: "/calculators/garden-and-soil", description: "Soil and mulch for the beds that border your hardscape." },
    ],
  },
  {
    slug: "construction",
    name: "Outdoor Construction",
    icon: "paver",
    tagline: "Concrete, fences, and deck lumber takeoffs",
    intro: [
      "Structural projects punish guessing: a slab short one yard of concrete, a fence run missing three pickets, a deck order without enough fasteners. These calculators produce complete material takeoffs — concrete for slabs, footings, columns, and post holes; fence posts, rails, and pickets with gates; deck boards, joists, and screws.",
      "The engines round purchase quantities up to whole bags, boards, and boxes, add editable waste allowances, and state their design assumptions in plain language so you know exactly what the estimate does and doesn’t cover. They help you plan and budget — local building codes and manufacturer span tables are still the authority.",
    ],
    guides: [
      { label: "Hardscaping calculators", href: "/calculators/hardscaping", description: "Gravel base and paver surfaces adjacent to your structures." },
      { label: "Garden & Soil calculators", href: "/calculators/garden-and-soil", description: "Backfill and topsoil around new construction." },
    ],
  },
  {
    slug: "irrigation",
    name: "Irrigation & Water",
    icon: "droplet",
    tagline: "Emitters, flow rates, schedules, and water costs",
    intro: [
      "Watering is where plant health and utility bills meet. This calculator converts your system’s hardware — emitters, micro-sprays, or sprinkler heads — into gallons per session, gallons per week, and a depth-per-week figure you can compare against what your plants and climate actually demand.",
      "There is no universal watering schedule: climate, soil, plant type, and local restrictions all matter. That’s why the output shows the math rather than prescribing a routine, and why the water price is editable so the monthly cost matches your own utility bill.",
    ],
    guides: [
      { label: "Lawn & Grass calculators", href: "/calculators/lawn-and-grass", description: "Fertilizer and seed schedules pair with watering plans." },
      { label: "Garden & Soil calculators", href: "/calculators/garden-and-soil", description: "Compost and mulch reduce evaporation and watering frequency." },
    ],
  },
];

export const CALCULATORS: CalculatorMeta[] = [
  {
    id: "sod",
    name: "Sod Calculator",
    path: "/toolbox/lawn-landscape/sod-calculator",
    category: "lawn-and-grass",
    icon: "leaf",
    tagline: "Sod area, pallets, and installation cost",
    blurb: "Measures your lawn in square feet, adds a waste allowance, and converts it into pallets of sod with material and professional installation costs.",
  },
  {
    id: "gravel",
    name: "Gravel Calculator",
    path: "/calculators/gravel-calculator",
    category: "hardscaping",
    icon: "pebbles",
    tagline: "Driveways, paths, and decorative rock",
    blurb: "Rectangular, circular, and custom areas with depth, waste, editable density, tonnage, bag and bulk quantities, and delivery cost.",
  },
  {
    id: "mulch",
    name: "Mulch Calculator",
    path: "/calculators/mulch-calculator",
    category: "garden-and-soil",
    icon: "sprout",
    tagline: "Beds at the right depth, in bags or bulk",
    blurb: "Bed area and depth into cubic yards plus 2 and 3 cu ft bag counts, with mulch types, waste allowance, and a bulk-delivery comparison.",
  },
  {
    id: "topsoil",
    name: "Topsoil Calculator",
    path: "/calculators/topsoil-calculator",
    category: "garden-and-soil",
    icon: "soil",
    tagline: "Lawns, beds, and regrading fills",
    blurb: "Area and depth into cubic yards with a settling allowance, bag quantities, estimated weight from an editable density, and cost.",
  },
  {
    id: "raised-bed-soil",
    name: "Raised Bed Soil Calculator",
    path: "/calculators/raised-bed-soil-calculator",
    category: "garden-and-soil",
    icon: "layers",
    tagline: "Fill any number of beds with the right mix",
    blurb: "Multiple rectangular or round beds, inside dimensions, a customizable 60/30/10-style soil mix, and per-material bag counts.",
  },
  {
    id: "grass-seed",
    name: "Grass Seed Calculator",
    path: "/calculators/grass-seed-calculator",
    category: "lawn-and-grass",
    icon: "leaf",
    tagline: "New lawns and overseeding, by species",
    blurb: "Lawn area and an editable, species-aware seeding rate into pounds and kilograms, package counts, waste allowance, and cost.",
  },
  {
    id: "concrete",
    name: "Concrete Calculator",
    path: "/calculators/concrete-calculator",
    category: "construction",
    icon: "cube",
    tagline: "Slabs, footings, columns, post holes",
    blurb: "Project-specific volumes in cubic yards, bag counts from an editable bag yield, a ready-mix comparison, and waste allowance.",
  },
  {
    id: "paver",
    name: "Paver Calculator",
    path: "/calculators/paver-calculator",
    category: "hardscaping",
    icon: "paver",
    tagline: "Patios with base and bedding sand",
    blurb: "Paver count by pattern and cutting waste, gravel base and bedding sand volumes, tonnage, and material costs.",
  },
  {
    id: "compost",
    name: "Compost Calculator",
    path: "/calculators/compost-calculator",
    category: "garden-and-soil",
    icon: "sprout",
    tagline: "Bed amendments and lawn topdressing",
    blurb: "Area and application depth into cubic yards, bag quantities, rough weight, and a bag-versus-bulk cost comparison.",
  },
  {
    id: "fence",
    name: "Fence Calculator",
    path: "/calculators/fence-calculator",
    category: "construction",
    icon: "fence",
    tagline: "Posts, rails, pickets, and concrete",
    blurb: "Fence length and spacing into posts, pickets, rail boards, and post concrete — with gates, waste, and lumber costs.",
  },
  {
    id: "deck-board",
    name: "Deck Board Calculator",
    path: "/calculators/deck-board-calculator",
    category: "construction",
    icon: "board",
    tagline: "Boards, joists, and fastener takeoffs",
    blurb: "Deck size into board count from width, gap, and length; joists from spacing; screw boxes from a 2-per-joint estimate.",
  },
  {
    id: "fertilizer",
    name: "Fertilizer Calculator",
    path: "/calculators/fertilizer-calculator",
    category: "lawn-and-grass",
    icon: "fertilizer",
    tagline: "Bag math from your nitrogen target",
    blurb: "Lawn size, bag size, and bag nitrogen percentage into required product weight, bag count, and cost — rate always follows your label.",
  },
  {
    id: "irrigation",
    name: "Irrigation Calculator",
    path: "/calculators/irrigation-calculator",
    category: "irrigation",
    icon: "droplet",
    tagline: "Flow, schedule, and water cost",
    blurb: "Emitter or head count and flow rate into gallons per session, week, and month, with a depth-per-week equivalent and cost estimate.",
  },
];

export function calculatorsByCategory(slug: string): CalculatorMeta[] {
  return CALCULATORS.filter((c) => c.category === slug);
}

export function categoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function calculatorById(id: string): CalculatorMeta | undefined {
  return CALCULATORS.find((c) => c.id === id);
}
