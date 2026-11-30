// Gravel calculator engine: volume (cu ft / yd³ / m³), tonnage from an
// editable density, bag and bulk quantities, and cost with delivery.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import {
  densityTonPerYd3ToTPerM3,
  ft3ToM3,
  m3ToFt3,
  shortTonToT,
} from "../conversions.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 20, width: 10, diameter: 14, area: 200, depth: 4, waste: 10, density: 1.4, bagSize: 0.5, bagPrice: 6.5, price: 55, delivery: 60 },
  options: { shape: "rect" },
};

interface GravelResult {
  area: number;
  volumeOrdered: number; // ft³ (us) or m³ (metric)
  bulkUnits: number; // yd³ (us) or m³ (metric)
  weight: number; // short tons (us) or tonnes (metric)
  bags: number;
  bulkCost: number;
  bagCost: number;
  total: number;
}

function computeGravel(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): GravelResult {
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
  const depth = us ? values.depth / 12 : values.depth / 100; // ft / m
  const volumeOrdered = area * depth * (1 + values.waste / 100);
  const bulkUnits = us ? volumeOrdered / 27 : volumeOrdered;
  const weight = us ? bulkUnits * values.density : bulkUnits * values.density;
  const bags = us
    ? ceilQty(volumeOrdered / values.bagSize)
    : ceilQty(volumeOrdered / (values.bagSize / 1000));
  const bulkCost = weight * values.price;
  const bagCost = bags * values.bagPrice;
  return { area, volumeOrdered, bulkUnits, weight, bags, bulkCost, bagCost, total: bulkCost + values.delivery };
}

export function exampleSteps() {
  const r = computeGravel(EXAMPLE.values, EXAMPLE.options, "us");
  const area = 200;
  const volPlain = area * (4 / 12);
  return [
    { step: "Measured area", calc: "20 × 10", result: `${fmtNum(area)} sq ft` },
    { step: "Volume at 4 in deep", calc: "200 × 4 ÷ 12", result: `${fmtNum(volPlain)} cu ft` },
    { step: "Order volume (incl. 10% waste)", calc: `${fmtNum(volPlain)} × 1.10`, result: `${fmtNum(r.volumeOrdered)} cu ft` },
    { step: "Convert to cubic yards", calc: `${fmtNum(r.volumeOrdered)} ÷ 27`, result: `${fmtNum(r.bulkUnits)} cu yd` },
    { step: "Estimated weight", calc: `${fmtNum(r.bulkUnits)} × 1.4 tons/yd³`, result: `${fmtNum(r.weight)} tons`, },
    { step: "Bulk material cost", calc: `${fmtNum(r.weight)} × $55`, result: fmtUSD(r.bulkCost) },
    { step: "Total with delivery", calc: `${fmtUSD(r.bulkCost)} + ${fmtUSD(60)}`, result: fmtUSD(r.total), total: true },
  ];
}

export const gravelEngine: CalcEngine = {
  id: "gravel",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeGravel(values, options, unit);
    const volUnit = us ? "cu yd" : "m³";
    const weightUnit = us ? "short tons" : "tonnes";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Gravel shopping list",
        rows: [
          {
            item: "Bulk gravel (loose)",
            detail: `${fmtNum(r.bulkUnits)} ${volUnit} at ${fmtNum(values.density)} ${us ? "tons/yd³" : "t/m³"} — density is editable`,
            quantity: `${fmtNum(r.weight)} ${weightUnit}`,
          },
          {
            item: "Bagged gravel (alternative)",
            detail: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags`,
            quantity: `${fmtNum(r.bags)} bags`,
          },
          {
            item: "Delivery (bulk orders)",
            detail: "Flat fee — ask your supplier; distance and load size change it",
            quantity: fmtUSD(values.delivery),
          },
        ],
        note: `Bagged alternative costs about ${fmtUSD(r.bagCost)} — bulk is almost always cheaper per ${us ? "yard" : "m³"} for projects this size.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(r.bulkUnits),
        unit: volUnit,
        caption: us ? "cubic yards of gravel to order (incl. waste)" : "cubic meters of gravel to order (incl. waste)",
      },
      stats: [
        { label: "Covered area", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Order volume", value: fmtNum(r.volumeOrdered), unit: us ? "cu ft" : "m³", sub: `Includes ${fmtNum(values.waste)}% waste allowance` },
        { label: "Estimated weight", value: fmtNum(r.weight), unit: weightUnit, sub: `At ${fmtNum(values.density)} ${us ? "tons/yd³" : "t/m³"} — confirm with your supplier` },
        { label: "Bags (alternative)", value: fmtNum(r.bags), unit: "bags", sub: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} each` },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Bulk gravel", note: `${fmtNum(r.weight)} ${weightUnit} × ${fmtUSD(values.price)} per ${us ? "ton" : "tonne"}`, amount: r.bulkCost },
          { label: "Delivery", note: "Editable flat fee", amount: values.delivery },
        ],
        total: r.total,
        note: `Bagged alternative: ≈ ${fmtUSD(r.bagCost)}. Prices are editable planning figures — enter your local quarry or landscape-supply quote.`,
      },
      notes: [
        "Depth guidance: about 2–4 in for decorative beds and walkways, 4–6 in for driveways — compacting in layers matters more than extra depth.",
        "The density default (loose mixed gravel) varies by rock type and moisture, so weigh-based tonnage is an estimate. Order by volume where possible and confirm tonnage with the supplier.",
      ],
      summary: {
        tool: "Gravel",
        headline: `${fmtNum(r.bulkUnits)} ${volUnit} of gravel (≈ ${fmtNum(r.weight)} ${weightUnit})`,
        lines: [
          `Area: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} at ${fmtNum(values.depth)} ${us ? "in" : "cm"} deep`,
          `Order ${fmtNum(r.bulkUnits)} ${volUnit} incl. ${fmtNum(values.waste)}% waste (≈ ${fmtNum(r.weight)} ${weightUnit})`,
          `Or ≈ ${fmtNum(r.bags)} bags (${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"})`,
          `Estimated cost: ${fmtUSD(r.total)} (bulk + delivery)`,
        ],
      },
    };
  },
  fields: [
    {
      key: "shape",
      kind: "select",
      label: "Area shape",
      hint: "Rectangle uses length × width; circle uses diameter; custom lets you enter the area you measured directly.",
      options: [
        { value: "rect", label: "Rectangle" },
        { value: "circle", label: "Circle" },
        { value: "custom", label: "Custom area (enter sq ft)" },
      ],
      defaults: "rect",
    },
    {
      key: "length", kind: "number", label: "Length", hint: "Longest side of the gravel area.",
      defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" },
      max: { us: 10000, metric: 3000 },
      hideWhen: (s) => s.options.shape !== "rect",
    },
    {
      key: "width", kind: "number", label: "Width", hint: "Shorter side, perpendicular to the length.",
      defaults: { us: 10, metric: 3 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" },
      max: { us: 10000, metric: 3000 },
      hideWhen: (s) => s.options.shape !== "rect",
    },
    {
      key: "diameter", kind: "number", label: "Diameter", hint: "Full width of the circle across its center.",
      defaults: { us: 14, metric: 4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" },
      max: { us: 5000, metric: 1500 },
      hideWhen: (s) => s.options.shape !== "circle",
    },
    {
      key: "area", kind: "number", label: "Gravel area", hint: "Total area you measured — include every section you plan to cover.",
      defaults: { us: 200, metric: 20 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" },
      max: { us: 1000000, metric: 100000 },
      hideWhen: (s) => s.options.shape !== "custom",
    },
    {
      key: "depth", kind: "number", label: "Gravel depth", hint: "Finished depth of compacted gravel. Walkways and beds: 2–4 in. Driveways: 4–6 in laid in compacted layers.",
      defaults: { us: 4, metric: 10 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" },
      chips: { us: [2, 3, 4, 6], metric: [5, 8, 10, 15] }, max: { us: 60, metric: 150 },
    },
    {
      key: "waste", kind: "number", label: "Waste allowance", hint: "Extra for uneven subgrade, spillage, and compaction losses. 5–15% is typical for gravel.",
      defaults: 10, unitLabel: "%", suffix: "%", chips: { us: [0, 5, 10, 15], metric: [0, 5, 10, 15] }, max: { us: 50, metric: 50 },
    },
    {
      key: "density", kind: "number", label: "Gravel density", hint: "Weight per unit volume, used for tonnage. Loose mixed gravel ≈ 1.4 tons/yd³ (1.66 t/m³). Crushed rock and wet material run heavier — your supplier’s scale ticket is the real number.",
      defaults: { us: 1.4, metric: 1.66 }, unitLabel: { us: "tons per cu yd", metric: "tonnes per m³" }, suffix: { us: "t/yd³", metric: "t/m³" },
      max: { us: 5, metric: 6 },
    },
    {
      key: "bagSize", kind: "number", label: "Bag size (alternative)", hint: "Only used for the bagged-quantity comparison. Common bags: 0.5 cu ft (US) or 25 L (metric).",
      defaults: { us: 0.5, metric: 25 }, unitLabel: { us: "cu ft per bag", metric: "L per bag" }, suffix: { us: "ft³", metric: "L" },
      max: { us: 100, metric: 3000 },
    },
    {
      key: "bagPrice", kind: "number", label: "Bag price", hint: "Per-bag price for the bagged alternative.",
      defaults: 6.5, unitLabel: "$ per bag", suffix: "$",
      max: { us: 200, metric: 200 },
    },
    {
      key: "price", kind: "number", label: "Gravel price", hint: "Bulk price quoted by your quarry or landscape supply yard. Enter your local quote for an accurate total.",
      defaults: { us: 55, metric: 60 }, unitLabel: { us: "$ per ton", metric: "$ per tonne" }, suffix: { us: "$/ton", metric: "$/t" },
      max: { us: 5000, metric: 5000 },
    },
    {
      key: "delivery", kind: "number", label: "Delivery fee", hint: "Flat delivery charge for a bulk load. Varies with distance and truck size — ask when you get the quote.",
      defaults: 60, unitLabel: "$ flat", suffix: "$", positive: false,
      max: { us: 5000, metric: 5000 },
    },
  ],
};

// Re-export for tests that verify unit conversion consistency.
export const _internals = { computeGravel, densityTonPerYd3ToTPerM3, shortTonToT, ft3ToM3, m3ToFt3 };
