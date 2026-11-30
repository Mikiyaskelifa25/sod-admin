// Concrete calculator engine: slabs, footings, columns, and post holes.
// Volume in cu ft / cu yd / m³, bag counts from editable bag yield,
// ready-mix alternative, waste allowance, and costs.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 20, width: 10, thickness: 4, footingLength: 40, footingWidth: 16, footingDepth: 8, columnCount: 4, columnDiameter: 12, columnHeight: 8, holeCount: 6, holeDiameter: 12, holeDepth: 36, waste: 5, bagYield: 0.6, bagPrice: 6.5, readyMixPrice: 165 },
  options: { projectType: "slab" },
};

interface ConcreteResult {
  volume: number; // plain ft³ (us) or m³ (metric)
  volumeOrdered: number;
  bulkUnits: number; // yd³ (us) or m³ (metric)
  bags: number;
  bagCost: number;
  readyMixCost: number;
}

function projectVolume(values: Record<string, number>, options: Record<string, string>, unit: UnitSystem): number {
  const us = unit === "us";
  const type = options.projectType ?? "slab";
  if (type === "slab") {
    const t = us ? values.thickness / 12 : values.thickness / 100;
    return values.length * values.width * t;
  }
  if (type === "footings") {
    const w = us ? values.footingWidth / 12 : values.footingWidth / 100;
    const d = us ? values.footingDepth / 12 : values.footingDepth / 100;
    return values.footingLength * w * d;
  }
  if (type === "columns") {
    const r = us ? values.columnDiameter / 24 : values.columnDiameter / 200;
    const h = us ? values.columnHeight : values.columnHeight;
    return values.columnCount * Math.PI * r * r * h;
  }
  const r = us ? values.holeDiameter / 24 : values.holeDiameter / 200;
  const d = us ? values.holeDepth / 12 : values.holeDepth / 100;
  return values.holeCount * Math.PI * r * r * d;
}

function computeConcrete(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): ConcreteResult {
  const us = unit === "us";
  const volume = projectVolume(values, options, unit);
  const volumeOrdered = volume * (1 + values.waste / 100);
  const bulkUnits = us ? volumeOrdered / 27 : volumeOrdered;
  const bagYield = us ? values.bagYield : values.bagYield;
  const bags = ceilQty(volumeOrdered / bagYield);
  const bagCost = bags * values.bagPrice;
  const readyMixCost = us ? bulkUnits * values.readyMixPrice : bulkUnits * values.readyMixPrice;
  return { volume, volumeOrdered, bulkUnits, bags, bagCost, readyMixCost };
}

export function exampleSteps() {
  const r = computeConcrete(EXAMPLE.values, EXAMPLE.options, "us");
  const plain = 20 * 10 * (4 / 12);
  return [
    { step: "Slab volume", calc: "20 × 10 × 4 ÷ 12", result: `${fmtNum(plain)} cu ft` },
    { step: "Add 5% waste allowance", calc: `${fmtNum(plain)} × 1.05`, result: `${fmtNum(r.volumeOrdered)} cu ft` },
    { step: "Convert to cubic yards", calc: `${fmtNum(r.volumeOrdered)} ÷ 27`, result: `${fmtNum(r.bulkUnits)} cu yd` },
    { step: "80-lb bags (0.60 cu ft each)", calc: `ceil(${fmtNum(r.volumeOrdered)} ÷ 0.6)`, result: `${fmtNum(r.bags)} bags` },
    { step: "Bagged cost", calc: `${fmtNum(r.bags)} × $6.50`, result: fmtUSD(r.bagCost) },
    { step: "Ready-mix cost", calc: `${fmtNum(r.bulkUnits)} × $165`, result: fmtUSD(r.readyMixCost), total: true },
  ];
}

export const concreteEngine: CalcEngine = {
  id: "concrete",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeConcrete(values, options, unit);
    const volUnit = us ? "cu yd" : "m³";
    const type = options.projectType ?? "slab";
    const typeLabel =
      type === "footings" ? "continuous footings" : type === "columns" ? "columns" : type === "post-holes" ? "post holes" : "a slab";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Concrete shopping list",
        rows: [
          { item: "Bagged concrete mix", detail: `${fmtNum(values.bagYield)} ${us ? "cu ft" : "m³"} yield per bag (editable — an 80-lb bag yields ≈ 0.60 cu ft)`, quantity: `${fmtNum(r.bags)} bags` },
          { item: "Ready-mix delivery (alternative)", detail: `Order in ${us ? "0.25–1 yd³" : "0.25–1 m³"} increments from a batch plant`, quantity: `${fmtNum(r.bulkUnits)} ${volUnit}` },
        ],
        note: `Bagged route ≈ ${fmtUSD(r.bagCost)}; ready-mix ≈ ${fmtUSD(r.readyMixCost)}. Past roughly 1 ${us ? "yd³" : "m³"} (about 45 × 80-lb bags mixed by hand), ready-mix delivery is usually faster, cheaper, and produces better concrete.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(r.bulkUnits),
        unit: volUnit,
        caption: `of concrete for ${typeLabel} (incl. ${fmtNum(values.waste)}% waste)`,
      },
      stats: [
        { label: "Formed volume", value: fmtNum(r.volume), unit: us ? "cu ft" : "m³", sub: `${typeLabel} × dimensions` },
        { label: "Order volume", value: fmtNum(r.volumeOrdered), unit: us ? "cu ft" : "m³", sub: `Includes ${fmtNum(values.waste)}% waste allowance` },
        { label: "Bags needed", value: fmtNum(r.bags), unit: "bags", sub: `${fmtNum(values.bagYield)} ${us ? "cu ft" : "m³"} yield each, rounded up` },
        { label: "Ready-mix volume", value: fmtNum(r.bulkUnits), unit: volUnit, sub: "Trucks usually bill by the yard" },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Bagged concrete", note: `${fmtNum(r.bags)} bags × ${fmtUSD(values.bagPrice)}`, amount: r.bagCost },
        ],
        total: r.bagCost,
        note: `Ready-mix alternative ≈ ${fmtUSD(r.readyMixCost)} (${fmtNum(r.bulkUnits)} ${volUnit} × ${fmtUSD(values.readyMixPrice)}/${us ? "yd³" : "m³"}). Batch plants charge short-load fees on small orders — ask for the full price before choosing.`,
      },
      notes: [
        "Standard slab thickness is about 4 in for patios and walkways, 5–6 in for driveways; footings and columns must follow your local building code — never scale structural concrete from a calculator alone.",
        "The waste allowance covers spillage, uneven subgrade, and over-excavation. Running short mid-pour creates a cold joint, so rounding up is cheap insurance.",
        "Curing takes about a week to handle foot traffic and roughly a month to reach most of its strength — plan around the weather, not just the math.",
      ],
      summary: {
        tool: "Concrete",
        headline: `${fmtNum(r.bulkUnits)} ${volUnit} of concrete (≈ ${fmtNum(r.bags)} bags)`,
        lines: [
          `${typeLabel}: ${fmtNum(r.volume)} ${us ? "cu ft" : "m³"} formed volume`,
          `Order ${fmtNum(r.volumeOrdered)} ${us ? "cu ft" : "m³"} incl. ${fmtNum(values.waste)}% waste = ${fmtNum(r.bulkUnits)} ${volUnit}`,
          `Bags: ${fmtNum(r.bags)} × ${fmtNum(values.bagYield)} ${us ? "cu ft" : "m³"} yield (≈ ${fmtUSD(r.bagCost)})`,
          `Ready-mix: ${fmtNum(r.bulkUnits)} ${volUnit} ≈ ${fmtUSD(r.readyMixCost)}`,
        ],
      },
    };
  },
  fields: [
    { key: "projectType", kind: "select", label: "Project type", hint: "Each type uses its own dimensions below.", options: [{ value: "slab", label: "Slab (patio, walkway, pad)" }, { value: "footings", label: "Continuous footings" }, { value: "columns", label: "Round columns" }, { value: "post-holes", label: "Round post holes" }], defaults: "slab" },
    { key: "length", kind: "number", label: "Slab length", hint: "Longest side of the slab.", defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.projectType !== "slab" },
    { key: "width", kind: "number", label: "Slab width", hint: "Shorter side of the slab.", defaults: { us: 10, metric: 3 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.projectType !== "slab" },
    { key: "thickness", kind: "number", label: "Slab thickness", hint: "4 in suits most patios and walkways; driveways typically need 5–6 in and reinforcement.", defaults: { us: 4, metric: 10 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, chips: { us: [4, 5, 6], metric: [10, 12.5, 15] }, max: { us: 36, metric: 90 }, hideWhen: (s) => s.options.projectType !== "slab" },
    { key: "footingLength", kind: "number", label: "Total footing length", hint: "Add up every footing run.", defaults: { us: 40, metric: 12 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.projectType !== "footings" },
    { key: "footingWidth", kind: "number", label: "Footing width", hint: "Width of the trench — code requirements vary by structure and frost depth, so confirm locally.", defaults: { us: 16, metric: 40 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 96, metric: 240 }, hideWhen: (s) => s.options.projectType !== "footings" },
    { key: "footingDepth", kind: "number", label: "Footing depth", hint: "Depth of the pour, not the trench depth.", defaults: { us: 8, metric: 20 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 96, metric: 240 }, hideWhen: (s) => s.options.projectType !== "footings" },
    { key: "columnCount", kind: "number", label: "Number of columns", hint: "How many round columns you’re pouring.", defaults: 4, unitLabel: "columns", max: { us: 200, metric: 200 }, hideWhen: (s) => s.options.projectType !== "columns" },
    { key: "columnDiameter", kind: "number", label: "Column diameter", hint: "Form diameter.", defaults: { us: 12, metric: 30 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 120, metric: 300 }, hideWhen: (s) => s.options.projectType !== "columns" },
    { key: "columnHeight", kind: "number", label: "Column height", hint: "Height of each column pour.", defaults: { us: 8, metric: 2.4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 60, metric: 20 }, hideWhen: (s) => s.options.projectType !== "columns" },
    { key: "holeCount", kind: "number", label: "Number of post holes", hint: "How many holes you’re filling — fence posts, deck footings, mailbox posts.", defaults: 6, unitLabel: "holes", max: { us: 500, metric: 500 }, hideWhen: (s) => s.options.projectType !== "post-holes" },
    { key: "holeDiameter", kind: "number", label: "Hole diameter", hint: "Usually 3× the post width — a 4×4 post gets a 12 in hole.", defaults: { us: 12, metric: 30 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 60, metric: 150 }, hideWhen: (s) => s.options.projectType !== "post-holes" },
    { key: "holeDepth", kind: "number", label: "Hole depth", hint: "Below the frost line for structural posts — check your local code depth.", defaults: { us: 36, metric: 90 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 120, metric: 300 }, hideWhen: (s) => s.options.projectType !== "post-holes" },
    { key: "waste", kind: "number", label: "Waste allowance", hint: "Extra for spillage, uneven subgrade, and over-excavation. 5–10% is typical; never pour to an exact calculated volume.", defaults: 5, unitLabel: "%", suffix: "%", chips: { us: [0, 5, 10], metric: [0, 5, 10] }, max: { us: 50, metric: 50 } },
    { key: "bagYield", kind: "number", label: "Yield per bag", hint: "Concrete produced by one bag: an 80-lb bag yields ≈ 0.60 cu ft, 60-lb ≈ 0.45, 40-lb ≈ 0.30. Metric 30-kg bags ≈ 0.014 m³. Check your bag’s stated yield.", defaults: { us: 0.6, metric: 0.014 }, unitLabel: { us: "cu ft per bag", metric: "m³ per bag" }, suffix: { us: "ft³", metric: "m³" }, max: { us: 5, metric: 0.2 } },
    { key: "bagPrice", kind: "number", label: "Bag price", hint: "Per-bag price at your home center.", defaults: 6.5, unitLabel: "$ per bag", suffix: "$", max: { us: 100, metric: 100 } },
    { key: "readyMixPrice", kind: "number", label: "Ready-mix price", hint: "Per cubic yard delivered from a local batch plant — ask about short-load fees.", defaults: { us: 165, metric: 216 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
  ],
};
