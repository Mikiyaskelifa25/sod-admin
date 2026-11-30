// Grass seed engine: area → seed quantity from a species-aware, user-editable
// application rate; new lawn vs overseeding; packages; waste; cost.
//
// NOTE ON RATES: there is no universal seeding rate. The defaults below are
// midpoints of commonly published extension ranges for each species, exposed
// as editable inputs. Users should always follow their seed bag label.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import { LB_PER_1000FT2_TO_G_PER_M2, kgToLb, lbToKg } from "../conversions.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 40, width: 25, diameter: 20, area: 1000, seedRate: 8, waste: 5, bagSize: 7, pricePerLb: 4.5 },
  options: { shape: "rect", mode: "new", species: "perennial-ryegrass" },
};

interface SeedResult {
  area: number;
  quantity: number; // lb (us) or kg (metric)
  packages: number;
  cost: number;
}

function computeSeed(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): SeedResult {
  const us = unit === "us";
  const shape = options.shape ?? "rect";
  const area = us
    ? shape === "rect"
      ? values.length * values.width
      : shape === "circle"
        ? Math.PI * (values.diameter / 2) ** 2
        : values.area
    : shape === "rect"
      ? values.length * values.width
      : shape === "circle"
        ? Math.PI * (values.diameter / 2) ** 2
        : values.area;
  // US: (sq ft ÷ 1,000) × lb/1,000 sq ft = lb. Metric: m² × g/m² ÷ 1,000 = kg.
  const quantity = us
    ? (area / 1000) * values.seedRate * (1 + values.waste / 100)
    : (area * values.seedRate * (1 + values.waste / 100)) / 1000;
  const packages = ceilQty(quantity / values.bagSize);
  const cost = quantity * values.pricePerLb;
  return { area, quantity, packages, cost };
}

export function exampleSteps() {
  const r = computeSeed(EXAMPLE.values, EXAMPLE.options, "us");
  const plain = (1000 / 1000) * 8;
  return [
    { step: "Lawn area", calc: "40 × 25", result: `${fmtNum(r.area)} sq ft` },
    { step: "Seed at 8 lb per 1,000 sq ft", calc: "1,000 ÷ 1,000 × 8", result: `${fmtNum(plain)} lb` },
    { step: "Add 5% waste allowance", calc: `${fmtNum(plain)} × 1.05`, result: `${fmtNum(r.quantity)} lb` },
    { step: "Packages (7 lb bags)", calc: `ceil(${fmtNum(r.quantity)} ÷ 7)`, result: `${fmtNum(r.packages)} bags` },
    { step: "Cost at $4.50 per lb", calc: `${fmtNum(r.quantity)} × $4.50`, result: fmtUSD(r.cost), total: true },
  ];
}

export const grassSeedEngine: CalcEngine = {
  id: "grass-seed",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeSeed(values, options, unit);
    const wUnit = us ? "lb" : "kg";
    const modeLabel = options.mode === "overseed" ? "overseeding" : "a new lawn";
    const speciesLabel =
      options.species === "kbg"
        ? "Kentucky bluegrass"
        : options.species === "tall-fescue"
          ? "Tall fescue"
          : options.species === "fine-fescue"
            ? "Fine fescue"
            : options.species === "bermuda"
              ? "Bermudagrass"
              : options.species === "zoysia"
                ? "Zoysia"
                : "Perennial ryegrass";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Seed shopping list",
        rows: [
          { item: `${speciesLabel} seed`, detail: `${fmtNum(values.seedRate)} ${us ? "lb/1,000 sq ft" : "g/m²"} for ${modeLabel} — follow your bag label`, quantity: `${fmtNum(r.quantity)} ${wUnit}` },
          { item: "Packages", detail: `${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} bags, rounded up`, quantity: `${fmtNum(r.packages)} bags` },
          { item: "Waste allowance", detail: `${fmtNum(values.waste)}% for spreader calibration and touch-ups`, quantity: `+${fmtNum(values.waste)}%` },
        ],
        note: "Buy the freshest seed with the highest germination percentage on the label — cheap seed with weeds and fillers costs more in the end.",
      },
    ];

    return {
      headline: {
        value: fmtNum(r.quantity),
        unit: wUnit,
        caption: `of ${speciesLabel.toLowerCase()} seed for ${modeLabel} (${fmtNum(r.packages)} × ${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} bags)`,
      },
      stats: [
        { label: "Lawn area", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Seed quantity", value: fmtNum(r.quantity), unit: wUnit, sub: `Rate ${fmtNum(values.seedRate)} ${us ? "lb/1,000 sq ft" : "g/m²"} + ${fmtNum(values.waste)}% waste` },
        { label: "Packages to buy", value: fmtNum(r.packages), unit: "bags", sub: `${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} each, rounded up` },
        { label: "Equivalent metric", value: us ? fmtNum(lbToKg(r.quantity)) : fmtNum(kgToLb(r.quantity)), unit: us ? "kg" : "lb", sub: "Same quantity, other unit system" },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Seed cost", note: `${fmtNum(r.quantity)} ${wUnit} × ${fmtUSD(values.pricePerLb)} per ${us ? "lb" : "kg"}`, amount: r.cost },
        ],
        total: r.cost,
        note: "Prices vary widely by species and seed quality — enter the price from your own supplier for a real budget.",
      },
      notes: [
        "There is no universal seeding rate: it depends on species, whether you’re seeding a new lawn or overseeding, and the seed tag (purity and germination). The rate field above is fully editable — match it to your bag label.",
        "Typical cool-season ranges (new lawns): Kentucky bluegrass ≈ 2–3, fine fescue ≈ 4–5, tall fescue ≈ 6–8, perennial ryegrass ≈ 6–9 lb/1,000 sq ft. Overseeding usually uses roughly half the new-lawn rate. Warm-season grasses such as bermudagrass (hulled) ≈ 1–2 lb/1,000 sq ft.",
        "Seed-to-soil contact and consistent moisture matter more than a few extra pounds of seed. Don’t exceed label rates — overcrowded seedlings compete and weaken.",
      ],
      summary: {
        tool: "Grass seed",
        headline: `${fmtNum(r.quantity)} ${wUnit} of ${speciesLabel.toLowerCase()} seed (${fmtNum(r.packages)} bags)`,
        lines: [
          `Area: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} · ${modeLabel}`,
          `Rate: ${fmtNum(values.seedRate)} ${us ? "lb/1,000 sq ft" : "g/m²"} (editable — check your seed label)`,
          `Buy: ${fmtNum(r.quantity)} ${wUnit} incl. ${fmtNum(values.waste)}% waste → ${fmtNum(r.packages)} × ${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} bags`,
          `Estimated cost: ${fmtUSD(r.cost)}`,
        ],
      },
    };
  },
  fields: [
    { key: "shape", kind: "select", label: "Lawn shape", hint: "Rectangle uses length × width; circle uses diameter; custom lets you enter the measured area directly.", options: [{ value: "rect", label: "Rectangle" }, { value: "circle", label: "Circle" }, { value: "custom", label: "Custom area (enter sq ft)" }], defaults: "rect" },
    { key: "length", kind: "number", label: "Lawn length", hint: "Longest side of the lawn.", defaults: { us: 40, metric: 12 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "width", kind: "number", label: "Lawn width", hint: "Shorter side, perpendicular to the length.", defaults: { us: 25, metric: 7.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "diameter", kind: "number", label: "Diameter", hint: "Full width of the circular lawn across its center.", defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.shape !== "circle" },
    { key: "area", kind: "number", label: "Lawn area", hint: "Total measured lawn area.", defaults: { us: 1000, metric: 95 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" }, max: { us: 1000000, metric: 100000 }, hideWhen: (s) => s.options.shape !== "custom" },
    { key: "mode", kind: "select", label: "Project type", hint: "New lawns need roughly twice the seed rate of overseeding. The rate stays editable either way.", options: [{ value: "new", label: "New lawn" }, { value: "overseed", label: "Overseeding an existing lawn" }], defaults: "new" },
    { key: "species", kind: "select", label: "Grass species", hint: "Sets the context for your list. The application-rate table on this page shows typical ranges per species — always confirm against your seed bag.", options: [{ value: "kbg", label: "Kentucky bluegrass" }, { value: "perennial-ryegrass", label: "Perennial ryegrass" }, { value: "tall-fescue", label: "Tall fescue" }, { value: "fine-fescue", label: "Fine fescue" }, { value: "bermuda", label: "Bermudagrass (hulled)" }, { value: "zoysia", label: "Zoysia" }], defaults: "perennial-ryegrass" },
    { key: "seedRate", kind: "number", label: "Seed application rate", hint: "Pounds of seed per 1,000 sq ft (grams per m² in metric). Editable on purpose: rates depend on species, seed tag, and supplier instructions — see the table on this page.", defaults: { us: 8, metric: 39 }, unitLabel: { us: "lb per 1,000 sq ft", metric: "g per m²" }, suffix: { us: "lb/1k", metric: "g/m²" }, max: { us: 50, metric: 250 } },
    { key: "waste", kind: "number", label: "Waste allowance", hint: "Small buffer for spreader calibration, uneven overlap, and touch-up passes. 5–10% is typical.", defaults: 5, unitLabel: "%", suffix: "%", chips: { us: [0, 5, 10], metric: [0, 5, 10] }, max: { us: 50, metric: 50 } },
    { key: "bagSize", kind: "number", label: "Seed bag size", hint: "Weight of one bag from your supplier — 3, 5, 7, and 25 lb bags are common in the US.", defaults: { us: 7, metric: 3 }, unitLabel: { us: "lb per bag", metric: "kg per bag" }, suffix: { us: "lb", metric: "kg" }, max: { us: 200, metric: 100 } },
    { key: "pricePerLb", kind: "number", label: "Seed price", hint: "Price per pound (per kilogram in metric) — varies a lot by species and quality.", defaults: { us: 4.5, metric: 9.9 }, unitLabel: { us: "$ per lb", metric: "$ per kg" }, suffix: { us: "$/lb", metric: "$/kg" }, max: { us: 500, metric: 1000 } },
  ],
};
