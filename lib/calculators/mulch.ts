// Mulch calculator engine: bed volume, cubic yards, 2/3 cu ft bag counts,
// optional bulk alternative, and cost estimation.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import { m3ToYd3 } from "../conversions.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 20, width: 8, diameter: 12, area: 160, depth: 3, waste: 0, density: 0.35, bagSize: 2, bagPrice: 4.5, bulkPrice: 55 },
  options: { shape: "rect", mulchType: "shredded-bark" },
};

interface MulchResult {
  area: number;
  volumeOrdered: number; // ft³ (us) or m³ (metric)
  bulkUnits: number; // yd³ (us) or m³ (metric)
  bagsSelected: number;
  bags2: number;
  bags3: number;
  weight: number;
  bagCost: number;
  bulkCost: number;
}

function computeMulch(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): MulchResult {
  const us = unit === "us";
  const shape = options.shape ?? "rect";
  const area =
    shape === "rect"
      ? values.length * values.width
      : shape === "circle"
        ? Math.PI * (values.diameter / 2) ** 2
        : values.area;
  const depth = us ? values.depth / 12 : values.depth / 100;
  const volumeOrdered = area * depth * (1 + values.waste / 100);
  const bulkUnits = us ? volumeOrdered / 27 : volumeOrdered;
  const bags2 = ceilQty(volumeOrdered / 2);
  const bags3 = ceilQty(volumeOrdered / 3);
  const bagsSelected = us
    ? ceilQty(volumeOrdered / values.bagSize)
    : ceilQty(volumeOrdered / (values.bagSize / 1000));
  const weight = bulkUnits * values.density;
  const bagCost = bagsSelected * values.bagPrice;
  const bulkCost = us ? bulkUnits * values.bulkPrice : bulkUnits * values.bulkPrice;
  return { area, volumeOrdered, bulkUnits, bagsSelected, bags2, bags3, weight, bagCost, bulkCost };
}

export function exampleSteps() {
  const r = computeMulch(EXAMPLE.values, EXAMPLE.options, "us");
  const volPlain = 160 * (3 / 12);
  return [
    { step: "Bed area", calc: "20 × 8", result: `${fmtNum(r.area)} sq ft` },
    { step: "Volume at 3 in deep", calc: "160 × 3 ÷ 12", result: `${fmtNum(volPlain)} cu ft` },
    { step: "Convert to cubic yards", calc: `${fmtNum(volPlain)} ÷ 27`, result: `${fmtNum(r.bulkUnits)} cu yd` },
    { step: "2 cu ft bags", calc: `ceil(${fmtNum(volPlain)} ÷ 2)`, result: `${fmtNum(r.bags2)} bags` },
    { step: "3 cu ft bags", calc: `ceil(${fmtNum(volPlain)} ÷ 3)`, result: `${fmtNum(r.bags3)} bags` },
    { step: "Cost at $4.50 per 2 cu ft bag", calc: `${fmtNum(r.bags2)} × $4.50`, result: fmtUSD(r.bags2 * 4.5), total: true },
  ];
}

export const mulchEngine: CalcEngine = {
  id: "mulch",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeMulch(values, options, unit);
    const volUnit = us ? "cu yd" : "m³";
    const typeLabel =
      options.mulchType === "wood-chips"
        ? "Wood chips"
        : options.mulchType === "straw"
          ? "Straw"
          : options.mulchType === "rubber"
            ? "Rubber mulch"
            : options.mulchType === "pine-bark"
              ? "Pine bark nuggets"
              : "Shredded bark";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Mulch shopping list",
        rows: [
          { item: `${typeLabel} — bagged`, detail: `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags (your selected size)`, quantity: `${fmtNum(r.bagsSelected)} bags` },
          { item: "Same volume in 2 cu ft bags", detail: "Common US retail size", quantity: `${fmtNum(r.bags2)} bags` },
          { item: "Same volume in 3 cu ft bags", detail: "Larger bags cost less per cu ft", quantity: `${fmtNum(r.bags3)} bags` },
          { item: "Bulk delivery (alternative)", detail: `Loose mulch by the ${us ? "yard" : "m³"} from a local supplier`, quantity: `${fmtNum(r.bulkUnits)} ${volUnit}` },
        ],
        note: `Bagged route ≈ ${fmtUSD(r.bagCost)}; bulk route ≈ ${fmtUSD(r.bulkCost)}. For beds over roughly 300 sq ft, bulk delivery is usually cheaper and faster.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(us ? r.bulkUnits : r.volumeOrdered),
        unit: us ? "cu yd" : "m³",
        caption: `of ${typeLabel.toLowerCase()} to order (${fmtNum(r.bagsSelected)} × ${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags)`,
      },
      stats: [
        { label: "Bed area", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Mulch volume", value: fmtNum(r.volumeOrdered), unit: us ? "cu ft" : "m³", sub: `Includes ${fmtNum(values.waste)}% waste allowance` },
        { label: "2 cu ft bags", value: fmtNum(r.bags2), unit: "bags", sub: "Rounded up to whole bags" },
        { label: "3 cu ft bags", value: fmtNum(r.bags3), unit: "bags", sub: "Rounded up to whole bags" },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Bagged mulch", note: `${fmtNum(r.bagsSelected)} bags × ${fmtUSD(values.bagPrice)}`, amount: r.bagCost },
        ],
        total: r.bagCost,
        note: `Bulk alternative: ${fmtNum(r.bulkUnits)} ${volUnit} × ${fmtUSD(values.bulkPrice)}/${us ? "yd³" : "m³"} ≈ ${fmtUSD(r.bulkCost)}${r.weight > 0 ? ` (≈ ${fmtNum(r.weight)} ${us ? "tons" : "t"} at ${fmtNum(values.density)} ${us ? "tons/yd³" : "t/m³"} — density varies a lot by material and moisture)` : ""}.`,
      },
      notes: [
        "Depth guidance: 2–3 in for most beds; up to 4 in around trees in new beds. Never pile mulch against trunks or stems (“mulch volcano”).",
        "Finer mulches settle faster; coarser nuggets resist compaction. Whatever you buy, refresh depth rather than stacking new mulch on old each year.",
      ],
      summary: {
        tool: "Mulch",
        headline: `${fmtNum(r.bagsSelected)} × ${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags of ${typeLabel.toLowerCase()} (≈ ${fmtNum(us ? r.bulkUnits : r.volumeOrdered)} ${volUnit})`,
        lines: [
          `Area: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} at ${fmtNum(values.depth)} ${us ? "in" : "cm"} deep`,
          `Bags: ${fmtNum(r.bagsSelected)} × ${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} (2 cu ft: ${fmtNum(r.bags2)}, 3 cu ft: ${fmtNum(r.bags3)})`,
          `Estimated cost: ${fmtUSD(r.bagCost)} bagged / ${fmtUSD(r.bulkCost)} bulk`,
        ],
      },
    };
  },
  fields: [
    {
      key: "shape", kind: "select", label: "Bed shape",
      hint: "Rectangle uses length × width; circle uses diameter; custom lets you enter the total bed area directly.",
      options: [
        { value: "rect", label: "Rectangle" },
        { value: "circle", label: "Circle" },
        { value: "custom", label: "Custom area (enter sq ft)" },
      ],
      defaults: "rect",
    },
    { key: "length", kind: "number", label: "Bed length", hint: "Longest side of the bed.", defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "width", kind: "number", label: "Bed width", hint: "Shorter side, perpendicular to the length.", defaults: { us: 8, metric: 2.4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "diameter", kind: "number", label: "Bed diameter", hint: "Full width of the round bed across its center.", defaults: { us: 12, metric: 3.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.shape !== "circle" },
    { key: "area", kind: "number", label: "Total bed area", hint: "Add up every bed you plan to mulch and enter the combined area.", defaults: { us: 160, metric: 15 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" }, max: { us: 1000000, metric: 100000 }, hideWhen: (s) => s.options.shape !== "custom" },
    {
      key: "mulchType", kind: "select", label: "Mulch type",
      hint: "Used to label your list. Density and price vary by material — adjust the fields below to match your supplier.",
      options: [
        { value: "shredded-bark", label: "Shredded bark / hardwood" },
        { value: "pine-bark", label: "Pine bark nuggets" },
        { value: "wood-chips", label: "Wood chips / arborist chips" },
        { value: "straw", label: "Straw" },
        { value: "rubber", label: "Rubber mulch" },
      ],
      defaults: "shredded-bark",
    },
    { key: "depth", kind: "number", label: "Mulch depth", hint: "2–3 in suits most beds; 4 in for new beds. More depth starves roots of oxygen and invites rot and rodents.", defaults: { us: 3, metric: 7.5 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, chips: { us: [2, 3, 4], metric: [5, 7.5, 10] }, max: { us: 24, metric: 60 } },
    { key: "waste", kind: "number", label: "Waste allowance", hint: "Usually 0% for delivered bulk; add a little for irregular beds or windy sites with light mulch.", defaults: 0, unitLabel: "%", suffix: "%", chips: { us: [0, 5, 10], metric: [0, 5, 10] }, max: { us: 50, metric: 50 } },
    { key: "density", kind: "number", label: "Mulch density (optional)", hint: "Only used for a rough weight estimate. Loose mulch runs ≈ 0.15–0.6 tons/yd³ (straw is light, wet hardwood heavy).", defaults: { us: 0.35, metric: 0.42 }, unitLabel: { us: "tons per cu yd", metric: "tonnes per m³" }, suffix: { us: "t/yd³", metric: "t/m³" }, max: { us: 5, metric: 6 } },
    { key: "bagSize", kind: "number", label: "Bag size", hint: "Volume of the bags you’ll buy — US retail bags are commonly 2 or 3 cu ft; metric bags 60–100 L.", defaults: { us: 2, metric: 60 }, unitLabel: { us: "cu ft per bag", metric: "L per bag" }, suffix: { us: "ft³", metric: "L" }, max: { us: 100, metric: 3000 } },
    { key: "bagPrice", kind: "number", label: "Bag price", hint: "Price per bag at your garden center.", defaults: 4.5, unitLabel: "$ per bag", suffix: "$", max: { us: 200, metric: 200 } },
    { key: "bulkPrice", kind: "number", label: "Bulk price (alternative)", hint: "Loose mulch delivered per cubic yard — ask a local supplier.", defaults: { us: 55, metric: 72 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
  ],
};
