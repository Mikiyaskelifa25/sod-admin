// Paver patio engine: paver count from pattern + cutting waste, gravel base
// and bedding sand volumes, tonnage, and material costs.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 12, width: 12, paverLength: 12, paverWidth: 12, waste: 10, baseDepth: 4, sandDepth: 1, baseDensity: 1.4, paverPrice: 3.5, basePrice: 45, sandPrice: 50 },
  options: { pattern: "running" },
};

interface PaverResult {
  area: number; // sq ft (us) or m² (metric)
  count: number;
  baseVolume: number; // ft³ (us) or m³ (metric)
  baseBulk: number; // yd³ (us) or m³ (metric)
  baseWeight: number; // short tons (us) or t (metric)
  sandVolume: number;
  sandBulk: number;
  paverCost: number;
  baseCost: number;
  sandCost: number;
  total: number;
}

function computePaver(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): PaverResult {
  const us = unit === "us";
  const area = us ? values.length * values.width : values.length * values.width;
  if (us) {
    const paverAreaIn2 = values.paverLength * values.paverWidth;
    const count = ceilQty(((area * 144) / paverAreaIn2) * (1 + values.waste / 100));
    const baseVolume = area * (values.baseDepth / 12);
    const baseBulk = baseVolume / 27;
    const baseWeight = baseBulk * values.baseDensity;
    const sandVolume = area * (values.sandDepth / 12);
    const sandBulk = sandVolume / 27;
    const paverCost = area * (1 + values.waste / 100) * values.paverPrice;
    const baseCost = baseBulk * values.basePrice;
    const sandCost = sandBulk * values.sandPrice;
    return { area, count, baseVolume, baseBulk, baseWeight, sandVolume, sandBulk, paverCost, baseCost, sandCost, total: paverCost + baseCost + sandCost };
  }
  const paverAreaM2 = (values.paverLength / 100) * (values.paverWidth / 100);
  const count = ceilQty((area / paverAreaM2) * (1 + values.waste / 100));
  const baseVolume = area * (values.baseDepth / 100);
  const baseWeight = baseVolume * values.baseDensity;
  const sandVolume = area * (values.sandDepth / 100);
  const paverCost = area * (1 + values.waste / 100) * values.paverPrice;
  const baseCost = baseVolume * values.basePrice;
  const sandCost = sandVolume * values.sandPrice;
  return { area, count, baseVolume, baseBulk: baseVolume, baseWeight, sandVolume, sandBulk: sandVolume, paverCost, baseCost, sandCost, total: paverCost + baseCost + sandCost };
}

export function exampleSteps() {
  const r = computePaver(EXAMPLE.values, EXAMPLE.options, "us");
  const paversPlain = (144 * 144) / (12 * 12);
  return [
    { step: "Patio area", calc: "12 × 12", result: `${fmtNum(r.area)} sq ft` },
    { step: "Pavers before waste", calc: "144 × 144 ÷ (12 × 12)", result: `${fmtNum(paversPlain)} pavers` },
    { step: "Add 10% cutting waste", calc: `${fmtNum(paversPlain)} × 1.10 → round up`, result: `${fmtNum(r.count)} pavers` },
    { step: "Gravel base (4 in)", calc: "144 × 4 ÷ 12 ÷ 27", result: `${fmtNum(r.baseBulk)} cu yd (≈ ${fmtNum(r.baseWeight)} tons)` },
    { step: "Bedding sand (1 in)", calc: "144 × 1 ÷ 12 ÷ 27", result: `${fmtNum(r.sandBulk)} cu yd` },
    { step: "Paver cost", calc: "144 × 1.10 × $3.50", result: fmtUSD(r.paverCost) },
    { step: "Total materials", calc: `${fmtUSD(r.paverCost)} + ${fmtUSD(r.baseCost)} + ${fmtUSD(r.sandCost)}`, result: fmtUSD(r.total), total: true },
  ];
}

export const paverEngine: CalcEngine = {
  id: "paver",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computePaver(values, options, unit);
    const areaUnit = us ? "sq ft" : "m²";
    const patternLabel =
      options.pattern === "herringbone" ? "Herringbone" : options.pattern === "stack" ? "Stack bond" : "Running bond";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Paver patio shopping list",
        rows: [
          { item: `Pavers (${patternLabel.toLowerCase()})`, detail: `${fmtNum(values.paverLength)} × ${fmtNum(values.paverWidth)} ${us ? "in" : "cm"} pavers incl. ${fmtNum(values.waste)}% cutting waste`, quantity: `${fmtNum(r.count)} pavers` },
          { item: "Gravel base", detail: `${fmtNum(values.baseDepth)} ${us ? "in" : "cm"} compacted at ${fmtNum(values.baseDensity)} ${us ? "tons/yd³" : "t/m³"}`, quantity: `${fmtNum(r.baseBulk)} ${us ? "cu yd" : "m³"} (≈ ${fmtNum(r.baseWeight)} ${us ? "tons" : "t"})` },
          { item: "Bedding sand", detail: `${fmtNum(values.sandDepth)} ${us ? "in" : "cm"} screeded layer — never thicker, it shifts`, quantity: `${fmtNum(r.sandBulk)} ${us ? "cu yd" : "m³"}` },
          { item: "Edge restraint + joint sand", detail: "Not volume-calculated — measure the perimeter for edging; polymeric or kiln-dry sand for joints", quantity: "Perimeter length" },
        ],
        note: "Order 5–15% extra pavers by pattern: stack bond cuts little, running bond more, herringbone the most. Keep a few spares after the job for future repairs.",
      },
    ];

    return {
      headline: {
        value: fmtNum(r.count),
        unit: "pavers",
        caption: `${patternLabel.toLowerCase()} pattern, incl. ${fmtNum(values.waste)}% cutting allowance`,
      },
      stats: [
        { label: "Patio area", value: fmtNum(r.area), unit: areaUnit, sub: "Length × width" },
        { label: "Paver count", value: fmtNum(r.count), unit: "pavers", sub: `Area ÷ paver size × ${fmtNum(values.waste)}% waste` },
        { label: "Gravel base", value: fmtNum(r.baseBulk), unit: us ? "cu yd" : "m³", sub: `${fmtNum(values.baseDepth)} ${us ? "in" : "cm"} compacted (≈ ${fmtNum(r.baseWeight)} ${us ? "tons" : "t"})` },
        { label: "Bedding sand", value: fmtNum(r.sandBulk), unit: us ? "cu yd" : "m³", sub: `${fmtNum(values.sandDepth)} ${us ? "in" : "cm"} screeded flat` },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Pavers", note: `${fmtNum(r.area)} ${areaUnit} × ${fmtNum(values.waste)}% × ${fmtUSD(values.paverPrice)}/${areaUnit}`, amount: r.paverCost },
          { label: "Gravel base", note: `${fmtNum(r.baseBulk)} ${us ? "cu yd" : "m³"} × ${fmtUSD(values.basePrice)}`, amount: r.baseCost },
          { label: "Bedding sand", note: `${fmtNum(r.sandBulk)} ${us ? "cu yd" : "m³"} × ${fmtUSD(values.sandPrice)}`, amount: r.sandCost },
        ],
        total: r.total,
        note: "Prices are editable planning figures — pavers especially vary by material (concrete, clay, natural stone). Add edging, joint sand, and tool rental to your real budget.",
      },
      notes: [
        "A 4 in compacted gravel base suits walkways and patios in mild climates; driveways and freeze-thaw regions need deeper, well-compacted base — follow local practice or manufacturer specs.",
        "Bedding sand stays at about 1 in: thicker sand layers let pavers creep and shift under foot traffic.",
        "Compacting in thin passes and keeping screed rails level does more for the finished patio than any quantity in this estimate.",
      ],
      summary: {
        tool: "Paver patio",
        headline: `${fmtNum(r.count)} pavers (${fmtNum(r.area)} ${areaUnit} patio)`,
        lines: [
          `${patternLabel}: ${fmtNum(r.count)} × ${fmtNum(values.paverLength)}×${fmtNum(values.paverWidth)} ${us ? "in" : "cm"} pavers incl. ${fmtNum(values.waste)}% waste`,
          `Base: ${fmtNum(r.baseBulk)} ${us ? "cu yd" : "m³"} gravel (≈ ${fmtNum(r.baseWeight)} ${us ? "tons" : "t"}) + ${fmtNum(r.sandBulk)} ${us ? "cu yd" : "m³"} sand`,
          `Estimated materials: ${fmtUSD(r.total)} (pavers ${fmtUSD(r.paverCost)}, base ${fmtUSD(r.baseCost)}, sand ${fmtUSD(r.sandCost)})`,
        ],
      },
    };
  },
  fields: [
    { key: "length", kind: "number", label: "Patio length", hint: "Longest side of the paved area. For irregular patios, over-estimate area or split into rectangles and run twice.", defaults: { us: 12, metric: 3.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 } },
    { key: "width", kind: "number", label: "Patio width", hint: "Shorter side, perpendicular to the length.", defaults: { us: 12, metric: 3.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 } },
    { key: "pattern", kind: "select", label: "Paver pattern", hint: "The pattern drives cutting waste: stack bond ≈ 5%, running bond ≈ 10%, herringbone ≈ 15%. The waste field stays editable.", options: [{ value: "stack", label: "Stack bond (≈ 5% waste)" }, { value: "running", label: "Running bond (≈ 10% waste)" }, { value: "herringbone", label: "Herringbone (≈ 15% waste)" }], defaults: "running" },
    { key: "paverLength", kind: "number", label: "Paver length", hint: "Face length of one paver.", defaults: { us: 12, metric: 30 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 60, metric: 150 } },
    { key: "paverWidth", kind: "number", label: "Paver width", hint: "Face width of one paver.", defaults: { us: 12, metric: 30 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 60, metric: 150 } },
    { key: "waste", kind: "number", label: "Cutting & waste allowance", hint: "Stack bond 5%, running bond 10%, herringbone 15% are common starting points — complex borders need more.", defaults: 10, unitLabel: "%", suffix: "%", chips: { us: [5, 10, 15, 20], metric: [5, 10, 15, 20] }, max: { us: 50, metric: 50 } },
    { key: "baseDepth", kind: "number", label: "Gravel base depth", hint: "Compacted depth. 4 in is a common patio minimum; driveways and freeze-thaw climates need more.", defaults: { us: 4, metric: 10 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, chips: { us: [4, 6, 8], metric: [10, 15, 20] }, max: { us: 24, metric: 60 } },
    { key: "baseDensity", kind: "number", label: "Base density", hint: "For tonnage. Compactable base gravel ≈ 1.4 tons/yd³ (1.66 t/m³).", defaults: { us: 1.4, metric: 1.66 }, unitLabel: { us: "tons per cu yd", metric: "tonnes per m³" }, suffix: { us: "t/yd³", metric: "t/m³" }, max: { us: 5, metric: 6 } },
    { key: "sandDepth", kind: "number", label: "Bedding sand depth", hint: "Screeded sand under the pavers — 1 in is the standard; thick sand layers cause shifting.", defaults: { us: 1, metric: 2.5 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 6, metric: 15 } },
    { key: "paverPrice", kind: "number", label: "Paver price", hint: "Price per square foot (per square meter in metric) — concrete pavers, clay, and stone differ widely.", defaults: { us: 3.5, metric: 38 }, unitLabel: { us: "$ per sq ft", metric: "$ per m²" }, suffix: { us: "$/sq ft", metric: "$/m²" }, max: { us: 500, metric: 5000 } },
    { key: "basePrice", kind: "number", label: "Base gravel price", hint: "Bulk price per cubic yard delivered.", defaults: { us: 45, metric: 59 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
    { key: "sandPrice", kind: "number", label: "Bedding sand price", hint: "Bulk price per cubic yard delivered.", defaults: { us: 50, metric: 65 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
  ],
};
