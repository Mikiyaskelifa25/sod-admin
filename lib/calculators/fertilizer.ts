// Fertilizer engine: lawn area + target nitrogen rate + bag N% → fertilizer
// weight, bag count, and cost.
//
// IMPORTANT (also stated on the page): the nitrogen rate is user-entered and
// must follow the product label and local extension recommendations.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import { kgToLb, lbToKg } from "../conversions.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 40, width: 25, diameter: 20, area: 1000, bagSize: 20, nitrogenPct: 24, nRate: 1, bagPrice: 40 },
  options: { shape: "rect" },
};

interface FertResult {
  area: number;
  fertilizer: number; // lb (us) or kg (metric)
  bags: number;
  cost: number;
}

function computeFert(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): FertResult {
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
  const nFraction = values.nitrogenPct / 100;
  const fertilizer = us
    ? ((area / 1000) * values.nRate) / nFraction
    : ((area * values.nRate) / 1000) / nFraction; // g → kg
  const bags = ceilQty(fertilizer / values.bagSize);
  const cost = bags * values.bagPrice;
  return { area, fertilizer, bags, cost };
}

export function exampleSteps() {
  const r = computeFert(EXAMPLE.values, EXAMPLE.options, "us");
  const nNeeded = (1000 / 1000) * 1;
  return [
    { step: "Lawn area", calc: "40 × 25", result: `${fmtNum(r.area)} sq ft` },
    { step: "Nitrogen needed at 1 lb N / 1,000 sq ft", calc: "1,000 ÷ 1,000 × 1", result: `${fmtNum(nNeeded)} lb N` },
    { step: "Convert to product (24% N)", calc: `${fmtNum(nNeeded)} ÷ 0.24`, result: `${fmtNum(r.fertilizer)} lb of fertilizer` },
    { step: "Bags (20 lb each)", calc: `ceil(${fmtNum(r.fertilizer)} ÷ 20)`, result: `${fmtNum(r.bags)} bag${r.bags === 1 ? "" : "s"}` },
    { step: "Cost", calc: `${fmtNum(r.bags)} × $40`, result: fmtUSD(r.cost), total: true },
  ];
}

export const fertilizerEngine: CalcEngine = {
  id: "fertilizer",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeFert(values, options, unit);
    const wUnit = us ? "lb" : "kg";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Fertilizer shopping list",
        rows: [
          { item: "Fertilizer product", detail: `${fmtNum(values.nitrogenPct)}% nitrogen (${fmtNum(values.nRate)} ${us ? "lb N / 1,000 sq ft" : "g N / m²"} target rate)`, quantity: `${fmtNum(r.fertilizer)} ${wUnit}` },
          { item: "Bags", detail: `${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} bags, rounded up`, quantity: `${fmtNum(r.bags)} bag${r.bags === 1 ? "" : "s"}` },
          { item: "Nitrogen applied", detail: "Product × N% — what you’re actually buying", quantity: `${fmtNum(us ? (r.fertilizer * values.nitrogenPct) / 100 : (r.fertilizer * values.nitrogenPct) / 100)} ${us ? "lb N" : "kg N"}` },
        ],
        note: "Store fertilizer sealed and dry, and buy only what one season needs — nutrients don’t improve with storage and some products lose potency.",
      },
    ];

    return {
      headline: {
        value: fmtNum(r.fertilizer),
        unit: wUnit,
        caption: `of ${fmtNum(values.nitrogenPct)}% N fertilizer (${fmtNum(r.bags)} × ${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} bag${r.bags === 1 ? "" : "s"})`,
      },
      stats: [
        { label: "Lawn area", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Nitrogen target", value: fmtNum(values.nRate), unit: us ? "lb N/1,000 sq ft" : "g N/m²", sub: "Editable — follow your product label" },
        { label: "Product required", value: fmtNum(r.fertilizer), unit: wUnit, sub: `At ${fmtNum(values.nitrogenPct)}% N in the bag` },
        { label: "Bags to buy", value: fmtNum(r.bags), unit: "bags", sub: `${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} each, rounded up` },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Fertilizer", note: `${fmtNum(r.bags)} bag${r.bags === 1 ? "" : "s"} × ${fmtUSD(values.bagPrice)}`, amount: r.cost },
        ],
        total: r.cost,
        note: "Enter the shelf price of your own product — N percentage, bag size, and brand swing the cost per pound of nitrogen enormously.",
      },
      notes: [
        "The application rate must follow the product label and your local extension recommendation — labels are law for the product, and over-application burns turf and wastes money. This calculator computes quantities; it does not set the rate.",
        "Nitrogen percentage is the first number on the bag (e.g. the 29 in 29-0-4). Slow-release products feed longer with less leaching risk than quick-release ones.",
        "Many regions restrict phosphorus on established lawns without a soil test showing a need — test your soil every few years instead of guessing.",
      ],
      summary: {
        tool: "Fertilizer",
        headline: `${fmtNum(r.fertilizer)} ${wUnit} of ${fmtNum(values.nitrogenPct)}% N fertilizer (${fmtNum(r.bags)} bag${r.bags === 1 ? "" : "s"})`,
        lines: [
          `Area: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} · target ${fmtNum(values.nRate)} ${us ? "lb N/1,000 sq ft" : "g N/m²"} (editable)`,
          `Product: ${fmtNum(r.fertilizer)} ${wUnit} at ${fmtNum(values.nitrogenPct)}% N → ${fmtNum(r.bags)} × ${fmtNum(values.bagSize)} ${us ? "lb" : "kg"} bags`,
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
    { key: "area", kind: "number", label: "Lawn area", hint: "Total fertilized lawn area — exclude beds and hardscape.", defaults: { us: 1000, metric: 95 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" }, max: { us: 1000000, metric: 100000 }, hideWhen: (s) => s.options.shape !== "custom" },
    { key: "nRate", kind: "number", label: "Nitrogen application rate", hint: "Your target rate of actual nitrogen. Common single applications run about 0.5–1 lb N per 1,000 sq ft — but the product label and your local extension recommendation are what count.", defaults: { us: 1, metric: 4.9 }, unitLabel: { us: "lb N per 1,000 sq ft", metric: "g N per m²" }, suffix: { us: "lb/1k", metric: "g/m²" }, max: { us: 10, metric: 50 } },
    { key: "nitrogenPct", kind: "number", label: "Nitrogen in the bag", hint: "The first number of the analysis on your bag (e.g. 29 in 29-0-4) as a percentage.", defaults: 24, unitLabel: "% nitrogen", suffix: "% N", max: { us: 50, metric: 50 } },
    { key: "bagSize", kind: "number", label: "Fertilizer bag size", hint: "Weight of one bag of your product — check the bag, sizes range widely.", defaults: { us: 20, metric: 9 }, unitLabel: { us: "lb per bag", metric: "kg per bag" }, suffix: { us: "lb", metric: "kg" }, max: { us: 200, metric: 100 } },
    { key: "bagPrice", kind: "number", label: "Bag price", hint: "Shelf price per bag of your product.", defaults: 40, unitLabel: "$ per bag", suffix: "$", max: { us: 500, metric: 500 } },
  ],
};
