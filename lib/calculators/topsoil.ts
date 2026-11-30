// Topsoil calculator engine: volume with settling allowance, cubic yards,
// bag counts, estimated weight, and cost.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 40, width: 25, diameter: 20, area: 1000, depth: 4, settling: 10, density: 1.2, bagSize: 1, bagPrice: 5.5, bulkPrice: 45 },
  options: { shape: "rect" },
};

interface TopsoilResult {
  area: number;
  volumeOrdered: number;
  bulkUnits: number;
  bags: number;
  weight: number;
  bagCost: number;
  bulkCost: number;
}

function computeTopsoil(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): TopsoilResult {
  const us = unit === "us";
  const shape = options.shape ?? "rect";
  const area =
    shape === "rect"
      ? values.length * values.width
      : shape === "circle"
        ? Math.PI * (values.diameter / 2) ** 2
        : values.area;
  const depth = us ? values.depth / 12 : values.depth / 100;
  const volumeOrdered = area * depth * (1 + values.settling / 100);
  const bulkUnits = us ? volumeOrdered / 27 : volumeOrdered;
  const bags = us
    ? ceilQty(volumeOrdered / values.bagSize)
    : ceilQty(volumeOrdered / (values.bagSize / 1000));
  const weight = bulkUnits * values.density;
  const bagCost = bags * values.bagPrice;
  const bulkCost = bulkUnits * values.bulkPrice;
  return { area, volumeOrdered, bulkUnits, bags, weight, bagCost, bulkCost };
}

export function exampleSteps() {
  const r = computeTopsoil(EXAMPLE.values, EXAMPLE.options, "us");
  const volPlain = 1000 * (4 / 12);
  return [
    { step: "Lawn area", calc: "40 × 25", result: `${fmtNum(r.area)} sq ft` },
    { step: "Volume at 4 in deep", calc: "1,000 × 4 ÷ 12", result: `${fmtNum(volPlain)} cu ft` },
    { step: "Add 10% settling allowance", calc: `${fmtNum(volPlain)} × 1.10`, result: `${fmtNum(r.volumeOrdered)} cu ft` },
    { step: "Convert to cubic yards", calc: `${fmtNum(r.volumeOrdered)} ÷ 27`, result: `${fmtNum(r.bulkUnits)} cu yd` },
    { step: "Estimated weight", calc: `${fmtNum(r.bulkUnits)} × 1.2 tons/yd³`, result: `${fmtNum(r.weight)} tons` },
    { step: "Bulk cost at $45/yd³", calc: `${fmtNum(r.bulkUnits)} × $45`, result: fmtUSD(r.bulkCost), total: true },
  ];
}

export const topsoilEngine: CalcEngine = {
  id: "topsoil",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeTopsoil(values, options, unit);
    const volUnit = us ? "cu yd" : "m³";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Topsoil shopping list",
        rows: [
          { item: "Bulk topsoil (delivered loose)", detail: `Screened topsoil, ${fmtNum(values.settling)}% settling allowance included`, quantity: `${fmtNum(r.bulkUnits)} ${volUnit}` },
          { item: "Bagged topsoil (alternative)", detail: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags`, quantity: `${fmtNum(r.bags)} bags` },
          { item: "Estimated weight", detail: `At ${fmtNum(values.density)} ${us ? "tons/yd³" : "t/m³"} (editable) — useful for delivery loads`, quantity: `${fmtNum(r.weight)} ${us ? "short tons" : "t"}` },
        ],
        note: `Bagged route ≈ ${fmtUSD(r.bagCost)} vs bulk ≈ ${fmtUSD(r.bulkCost)}. Bulk wins for anything over a few cubic yards; bags make sense for small patches and containers.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(r.bulkUnits),
        unit: volUnit,
        caption: "of topsoil to order (incl. settling allowance)",
      },
      stats: [
        { label: "Area to cover", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Order volume", value: fmtNum(r.volumeOrdered), unit: us ? "cu ft" : "m³", sub: `Includes ${fmtNum(values.settling)}% settling allowance` },
        { label: "Bagged equivalent", value: fmtNum(r.bags), unit: "bags", sub: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} each, rounded up` },
        { label: "Estimated weight", value: fmtNum(r.weight), unit: us ? "short tons" : "t", sub: "Density is editable — wet soil runs heavier" },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Bulk topsoil", note: `${fmtNum(r.bulkUnits)} ${volUnit} × ${fmtUSD(values.bulkPrice)}`, amount: r.bulkCost },
        ],
        total: r.bulkCost,
        note: `Bagged alternative ≈ ${fmtUSD(r.bagCost)} (${fmtNum(r.bags)} bags × ${fmtUSD(values.bagPrice)}). Prices are editable planning figures — get a local quote.`,
      },
      notes: [
        "Depth guidance: 4–6 in of screened topsoil supports most lawns and beds; blend with existing soil rather than creating a hard layer sandwich.",
        "Topsoil settles as air pockets collapse and organic matter breaks down — the settling allowance exists so you don’t end up 10% short.",
        "Quality varies hugely between suppliers: ask for screened, weed-free topsoil and, if possible, a note on its sand/silt/clay and organic content.",
      ],
      summary: {
        tool: "Topsoil",
        headline: `${fmtNum(r.bulkUnits)} ${volUnit} of topsoil (≈ ${fmtNum(r.weight)} ${us ? "tons" : "t"})`,
        lines: [
          `Area: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} at ${fmtNum(values.depth)} ${us ? "in" : "cm"} deep`,
          `Order ${fmtNum(r.bulkUnits)} ${volUnit} incl. ${fmtNum(values.settling)}% settling allowance`,
          `Or ≈ ${fmtNum(r.bags)} bags (${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"})`,
          `Estimated cost: ${fmtUSD(r.bulkCost)} bulk / ${fmtUSD(r.bagCost)} bagged`,
        ],
      },
    };
  },
  fields: [
    { key: "shape", kind: "select", label: "Area shape", hint: "Rectangle uses length × width; circle uses diameter; custom lets you enter the measured area directly.", options: [{ value: "rect", label: "Rectangle" }, { value: "circle", label: "Circle" }, { value: "custom", label: "Custom area (enter sq ft)" }], defaults: "rect" },
    { key: "length", kind: "number", label: "Length", hint: "Longest side of the area to cover.", defaults: { us: 40, metric: 12 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "width", kind: "number", label: "Width", hint: "Shorter side, perpendicular to the length.", defaults: { us: 25, metric: 7.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "diameter", kind: "number", label: "Diameter", hint: "Full width of the circle across its center.", defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.shape !== "circle" },
    { key: "area", kind: "number", label: "Area to cover", hint: "Total measured area — include every section.", defaults: { us: 1000, metric: 95 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" }, max: { us: 1000000, metric: 100000 }, hideWhen: (s) => s.options.shape !== "custom" },
    { key: "depth", kind: "number", label: "Soil depth", hint: "Finished depth of topsoil. 4–6 in suits most lawns and beds; 8–12 in if you’re filling deeply raised ground in stages.", defaults: { us: 4, metric: 10 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, chips: { us: [2, 4, 6, 8], metric: [5, 10, 15, 20] }, max: { us: 48, metric: 120 } },
    { key: "settling", kind: "number", label: "Settling allowance", hint: "Extra volume because topsoil settles after spreading and rain. 10–20% is a common planning figure.", defaults: 10, unitLabel: "%", suffix: "%", chips: { us: [0, 10, 20], metric: [0, 10, 20] }, max: { us: 50, metric: 50 } },
    { key: "density", kind: "number", label: "Topsoil density", hint: "Weight per unit volume for the tonnage estimate. Loose topsoil ≈ 1.0–1.3 tons/yd³ — wet soil runs heavier.", defaults: { us: 1.2, metric: 1.43 }, unitLabel: { us: "tons per cu yd", metric: "tonnes per m³" }, suffix: { us: "t/yd³", metric: "t/m³" }, max: { us: 5, metric: 6 } },
    { key: "bagSize", kind: "number", label: "Bag size (alternative)", hint: "Volume of bagged topsoil — commonly 1–1.5 cu ft bags in the US, 40 L in metric shops.", defaults: { us: 1, metric: 40 }, unitLabel: { us: "cu ft per bag", metric: "L per bag" }, suffix: { us: "ft³", metric: "L" }, max: { us: 100, metric: 3000 } },
    { key: "bagPrice", kind: "number", label: "Bag price", hint: "Price per bag at your garden center.", defaults: 5.5, unitLabel: "$ per bag", suffix: "$", max: { us: 200, metric: 200 } },
    { key: "bulkPrice", kind: "number", label: "Bulk price", hint: "Delivered price per cubic yard from a local supplier.", defaults: { us: 45, metric: 59 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
  ],
};
