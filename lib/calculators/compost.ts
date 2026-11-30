// Compost engine: garden bed amendment or lawn topdressing — volume, bags,
// bulk quantity, rough weight, and cost.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 20, width: 8, diameter: 12, area: 160, depth: 2, bagSize: 1.5, bagPrice: 6, bulkPrice: 40, density: 0.5 },
  options: { shape: "rect", application: "garden" },
};

interface CompostResult {
  area: number;
  volume: number; // ft³ (us) or m³ (metric)
  bulkUnits: number; // yd³ (us) or m³ (metric)
  bags: number;
  weight: number;
  bagCost: number;
  bulkCost: number;
}

function computeCompost(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): CompostResult {
  const us = unit === "us";
  const shape = options.shape ?? "rect";
  const area =
    shape === "rect"
      ? values.length * values.width
      : shape === "circle"
        ? Math.PI * (values.diameter / 2) ** 2
        : values.area;
  const depth = us ? values.depth / 12 : values.depth / 100;
  const volume = area * depth;
  const bulkUnits = us ? volume / 27 : volume;
  const bags = us
    ? ceilQty(volume / values.bagSize)
    : ceilQty(volume / (values.bagSize / 1000));
  const weight = bulkUnits * values.density;
  const bagCost = bags * values.bagPrice;
  const bulkCost = bulkUnits * values.bulkPrice;
  return { area, volume, bulkUnits, bags, weight, bagCost, bulkCost };
}

export function exampleSteps() {
  const r = computeCompost(EXAMPLE.values, EXAMPLE.options, "us");
  return [
    { step: "Bed area", calc: "20 × 8", result: `${fmtNum(r.area)} sq ft` },
    { step: "Volume at 2 in deep", calc: "160 × 2 ÷ 12", result: `${fmtNum(r.volume)} cu ft` },
    { step: "Convert to cubic yards", calc: `${fmtNum(r.volume)} ÷ 27`, result: `${fmtNum(r.bulkUnits)} cu yd` },
    { step: "1.5 cu ft bags", calc: `ceil(${fmtNum(r.volume)} ÷ 1.5)`, result: `${fmtNum(r.bags)} bags` },
    { step: "Bagged cost", calc: `${fmtNum(r.bags)} × $6.00`, result: fmtUSD(r.bagCost) },
    { step: "Bulk cost at $40/yd³", calc: `${fmtNum(r.bulkUnits)} × $40`, result: fmtUSD(r.bulkCost), total: true },
  ];
}

export const compostEngine: CalcEngine = {
  id: "compost",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeCompost(values, options, unit);
    const volUnit = us ? "cu yd" : "m³";
    const appLabel =
      options.application === "lawn"
        ? "Lawn topdressing"
        : options.application === "custom"
          ? "Custom depth"
          : "Garden bed amendment";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Compost shopping list",
        rows: [
          { item: "Bagged compost", detail: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags, rounded up`, quantity: `${fmtNum(r.bags)} bags` },
          { item: "Bulk compost (alternative)", detail: "Loose compost delivered by the yard", quantity: `${fmtNum(r.bulkUnits)} ${volUnit}` },
          { item: "Estimated weight", detail: `At ${fmtNum(values.density)} ${us ? "tons/yd³" : "t/m³"} (editable) — wet compost runs heavier`, quantity: `${fmtNum(r.weight)} ${us ? "short tons" : "t"}` },
        ],
        note: `Bagged route ≈ ${fmtUSD(r.bagCost)}; bulk ≈ ${fmtUSD(r.bulkCost)}. Bags make sense for small beds; bulk wins above roughly 1 ${us ? "yard" : "m³"}.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(r.bulkUnits),
        unit: volUnit,
        caption: `of compost for ${appLabel.toLowerCase()} (${fmtNum(r.bags)} × ${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags)`,
      },
      stats: [
        { label: "Area to treat", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Compost volume", value: fmtNum(r.volume), unit: us ? "cu ft" : "m³", sub: `Area × ${fmtNum(values.depth)} ${us ? "in" : "cm"} depth` },
        { label: "Bags needed", value: fmtNum(r.bags), unit: "bags", sub: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} each, rounded up` },
        { label: "Estimated weight", value: fmtNum(r.weight), unit: us ? "short tons" : "t", sub: "For delivery planning — density is editable" },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Bagged compost", note: `${fmtNum(r.bags)} bags × ${fmtUSD(values.bagPrice)}`, amount: r.bagCost },
        ],
        total: r.bagCost,
        note: `Bulk alternative ≈ ${fmtUSD(r.bulkCost)} (${fmtNum(r.bulkUnits)} ${volUnit} × ${fmtUSD(values.bulkPrice)}). Prices are editable — local bulk compost prices vary a lot with quality and screening.`,
      },
      notes: [
        "Depth guidance: work 1–3 in into garden beds before planting; topdress established lawns with only 1/4–1/2 in so grass still gets light — change the depth field to match your use.",
        "More compost is not always better: very thick layers on beds can smother roots and, on lawns, kill grass. Thin, repeated applications beat one deep dump.",
        "Use mature, finished compost — it should smell earthy, not sour. Fresh, hot compost can burn plants and tie up nitrogen in the soil.",
      ],
      summary: {
        tool: "Compost",
        headline: `${fmtNum(r.bulkUnits)} ${volUnit} of compost (${fmtNum(r.bags)} bags)`,
        lines: [
          `${appLabel}: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} at ${fmtNum(values.depth)} ${us ? "in" : "cm"}`,
          `Volume: ${fmtNum(r.volume)} ${us ? "cu ft" : "m³"} → ${fmtNum(r.bags)} × ${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags`,
          `Estimated cost: ${fmtUSD(r.bagCost)} bagged / ${fmtUSD(r.bulkCost)} bulk`,
        ],
      },
    };
  },
  fields: [
    { key: "application", kind: "select", label: "Application", hint: "Sets the typical depth: garden beds get 1–3 in worked into soil, lawns get a thin 1/4–1/2 in topdressing. The depth field stays editable.", options: [{ value: "garden", label: "Garden beds (1–3 in)" }, { value: "lawn", label: "Lawn topdressing (1/4–1/2 in)" }, { value: "custom", label: "Custom depth" }], defaults: "garden" },
    { key: "shape", kind: "select", label: "Area shape", hint: "Rectangle uses length × width; circle uses diameter; custom lets you enter the measured area directly.", options: [{ value: "rect", label: "Rectangle" }, { value: "circle", label: "Circle" }, { value: "custom", label: "Custom area (enter sq ft)" }], defaults: "rect" },
    { key: "length", kind: "number", label: "Bed length", hint: "Longest side of the area.", defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "width", kind: "number", label: "Bed width", hint: "Shorter side, perpendicular to the length.", defaults: { us: 8, metric: 2.4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "diameter", kind: "number", label: "Diameter", hint: "Full width of the circular bed across its center.", defaults: { us: 12, metric: 3.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.shape !== "circle" },
    { key: "area", kind: "number", label: "Area to treat", hint: "Total measured area — include every bed or lawn section.", defaults: { us: 160, metric: 15 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" }, max: { us: 1000000, metric: 100000 }, hideWhen: (s) => s.options.shape !== "custom" },
    { key: "depth", kind: "number", label: "Application depth", hint: "1–3 in for beds, 1/4–1/2 in for lawn topdressing. Decimal values are fine (0.5 in = half an inch).", defaults: { us: 2, metric: 5 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 12, metric: 30 } },
    { key: "bagSize", kind: "number", label: "Bag size", hint: "Volume of the bags you’ll buy — 1, 1.5, and 2 cu ft are common in the US; 40 L in metric shops.", defaults: { us: 1.5, metric: 40 }, unitLabel: { us: "cu ft per bag", metric: "L per bag" }, suffix: { us: "ft³", metric: "L" }, max: { us: 100, metric: 3000 } },
    { key: "bagPrice", kind: "number", label: "Bag price", hint: "Price per bag at your garden center.", defaults: 6, unitLabel: "$ per bag", suffix: "$", max: { us: 200, metric: 200 } },
    { key: "bulkPrice", kind: "number", label: "Bulk price (alternative)", hint: "Delivered price per cubic yard from a compost facility or landscape yard.", defaults: { us: 40, metric: 52 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
    { key: "density", kind: "number", label: "Compost density", hint: "Only used for the weight estimate. Finished compost ≈ 0.4–0.6 tons/yd³ depending on moisture.", defaults: { us: 0.5, metric: 0.59 }, unitLabel: { us: "tons per cu yd", metric: "tonnes per m³" }, suffix: { us: "t/yd³", metric: "t/m³" }, max: { us: 5, metric: 6 } },
  ],
};
