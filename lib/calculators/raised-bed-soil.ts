// Raised bed soil engine: multiple beds (rect/circle), inside dimensions,
// customizable soil mix percentages (topsoil/compost/aeration), bag & bulk
// quantities, and costs.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { bedCount: 2, length: 8, width: 4, diameter: 3, depth: 8, topsoilPct: 60, compostPct: 30, aerationPct: 10, bagSize: 1.5, bagPrice: 6, bulkPrice: 45 },
  options: { bedShape: "rect", mixMode: "standard" },
};

interface BedResult {
  perBedVolume: number; // ft³ (us) or m³ (metric)
  totalVolume: number;
  bulkUnits: number; // yd³ (us) or m³ (metric)
  topsoilVol: number;
  compostVol: number;
  aerationVol: number;
  topsoilBags: number;
  compostBags: number;
  aerationBags: number;
  totalBags: number;
  bagCost: number;
  bulkCost: number;
}

function mixPct(values: Record<string, number>, options: Record<string, string>) {
  if (options.mixMode === "custom") {
    return { top: values.topsoilPct, compost: values.compostPct, aeration: values.aerationPct };
  }
  return { top: 60, compost: 30, aeration: 10 };
}

function computeBeds(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): BedResult {
  const us = unit === "us";
  const bedShape = options.bedShape ?? "rect";
  const depth = us ? values.depth / 12 : values.depth / 100;
  const perBedVolume =
    bedShape === "rect"
      ? values.length * values.width * depth
      : Math.PI * (values.diameter / 2) ** 2 * depth;
  const totalVolume = perBedVolume * values.bedCount;
  const bulkUnits = us ? totalVolume / 27 : totalVolume;
  const pct = mixPct(values, options);
  const topsoilVol = (totalVolume * pct.top) / 100;
  const compostVol = (totalVolume * pct.compost) / 100;
  const aerationVol = (totalVolume * pct.aeration) / 100;
  const bagVol = us ? values.bagSize : values.bagSize / 1000;
  const bagsOf = (v: number) => ceilQty(v / bagVol);
  const topsoilBags = bagsOf(topsoilVol);
  const compostBags = bagsOf(compostVol);
  const aerationBags = bagsOf(aerationVol);
  const totalBags = topsoilBags + compostBags + aerationBags;
  const bagCost = totalBags * values.bagPrice;
  const bulkCost = bulkUnits * values.bulkPrice;
  return { perBedVolume, totalVolume, bulkUnits, topsoilVol, compostVol, aerationVol, topsoilBags, compostBags, aerationBags, totalBags, bagCost, bulkCost };
}

export function exampleSteps() {
  const r = computeBeds(EXAMPLE.values, EXAMPLE.options, "us");
  const perBed = 8 * 4 * (8 / 12);
  return [
    { step: "Soil per bed (inside dims)", calc: "8 × 4 × 8 ÷ 12", result: `${fmtNum(perBed)} cu ft` },
    { step: "Two beds", calc: `${fmtNum(perBed)} × 2`, result: `${fmtNum(r.totalVolume)} cu ft` },
    { step: "Convert to cubic yards", calc: `${fmtNum(r.totalVolume)} ÷ 27`, result: `${fmtNum(r.bulkUnits)} cu yd` },
    { step: "Topsoil (60%)", calc: `${fmtNum(r.totalVolume)} × 0.60`, result: `${fmtNum(r.topsoilVol)} cu ft → ${fmtNum(r.topsoilBags)} × 1.5 cu ft bags` },
    { step: "Compost (30%)", calc: `${fmtNum(r.totalVolume)} × 0.30`, result: `${fmtNum(r.compostVol)} cu ft → ${fmtNum(r.compostBags)} bags` },
    { step: "Aeration material (10%)", calc: `${fmtNum(r.totalVolume)} × 0.10`, result: `${fmtNum(r.aerationVol)} cu ft → ${fmtNum(r.aerationBags)} bags` },
    { step: "Bagged cost", calc: `${fmtNum(r.totalBags)} × $6.00`, result: fmtUSD(r.bagCost), total: true },
  ];
}

export const raisedBedSoilEngine: CalcEngine = {
  id: "raised-bed-soil",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeBeds(values, options, unit);
    const volUnit = us ? "cu yd" : "m³";
    const bagWord = `${fmtNum(values.bagSize)} ${us ? "cu ft" : "L"} bags`;
    const pct = mixPct(values, options);

    const breakdown: BreakdownGroup[] = [
      {
        title: "Soil mix shopping list",
        rows: [
          { item: "Topsoil", detail: `${fmtNum(pct.top)}% of the mix`, quantity: `${fmtNum(r.topsoilVol)} ${us ? "cu ft" : "m³"} → ${fmtNum(r.topsoilBags)} bags` },
          { item: "Compost", detail: `${fmtNum(pct.compost)}% of the mix`, quantity: `${fmtNum(r.compostVol)} ${us ? "cu ft" : "m³"} → ${fmtNum(r.compostBags)} bags` },
          { item: "Aeration material", detail: `${fmtNum(pct.aeration)}% — perlite, vermiculite, or coarse sand`, quantity: `${fmtNum(r.aerationVol)} ${us ? "cu ft" : "m³"} → ${fmtNum(r.aerationBags)} bags` },
          { item: "Bulk alternative", detail: `Total blend delivered loose`, quantity: `${fmtNum(r.bulkUnits)} ${volUnit}` },
        ],
        note: `Bags are rounded up per material, so the totals cover each ingredient. Bulk route ≈ ${fmtUSD(r.bulkCost)} vs bags ≈ ${fmtUSD(r.bagCost)}.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(r.bulkUnits),
        unit: volUnit,
        caption: `of blended soil for ${fmtNum(values.bedCount)} bed${values.bedCount === 1 ? "" : "s"} (${fmtNum(values.depth)} ${us ? "in" : "cm"} deep)`,
      },
      stats: [
        { label: "Soil per bed", value: fmtNum(r.perBedVolume), unit: us ? "cu ft" : "m³", sub: "Inside dimensions × depth" },
        { label: "Total soil volume", value: fmtNum(r.totalVolume), unit: us ? "cu ft" : "m³", sub: `${fmtNum(values.bedCount)} × per-bed volume` },
        { label: "Total bags", value: fmtNum(r.totalBags), unit: "bags", sub: `${bagWord}, rounded up per material` },
        { label: "Blend", value: `${fmtNum(pct.top)}/${fmtNum(pct.compost)}/${fmtNum(pct.aeration)}`, unit: "%", sub: "Topsoil / compost / aeration" },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Bagged soil mix", note: `${fmtNum(r.totalBags)} bags × ${fmtUSD(values.bagPrice)} across the three materials`, amount: r.bagCost },
        ],
        total: r.bagCost,
        note: `Bulk alternative ≈ ${fmtUSD(r.bulkCost)} (${fmtNum(r.bulkUnits)} ${volUnit} × ${fmtUSD(values.bulkPrice)}). For several deep beds, bulk delivery plus on-site blending is usually cheaper.`,
      },
      notes: [
        "The classic raised-bed blend is roughly 60% topsoil, 30% compost, 10% aeration material (perlite, vermiculite, or coarse sand) — switch to Custom to enter your own ratios; they must add up to 100%.",
        "Measure the INSIDE dimensions of the bed and subtract for boards wide enough to matter. Depth is what roots experience, so measure from the bottom board to the top rim minus an inch or two of freeboard for watering.",
        "Don’t fill beds with pure compost or pure topsoil alone: the mix balances water retention, drainage, nutrients, and weight.",
      ],
      summary: {
        tool: "Raised bed soil",
        headline: `${fmtNum(r.bulkUnits)} ${volUnit} of soil mix (${fmtNum(r.totalBags)} bags) for ${fmtNum(values.bedCount)} bed${values.bedCount === 1 ? "" : "s"}`,
        lines: [
          `${fmtNum(values.bedCount)} bed${values.bedCount === 1 ? "" : "s"} · ${fmtNum(r.perBedVolume)} ${us ? "cu ft" : "m³"} each · ${fmtNum(r.totalVolume)} ${us ? "cu ft" : "m³"} total`,
          `Mix ${fmtNum(pct.top)}/${fmtNum(pct.compost)}/${fmtNum(pct.aeration)} → topsoil ${fmtNum(r.topsoilVol)} ${us ? "cu ft" : "m³"}, compost ${fmtNum(r.compostVol)} ${us ? "cu ft" : "m³"}, aeration ${fmtNum(r.aerationVol)} ${us ? "cu ft" : "m³"}`,
          `Bags (${bagWord}): ${fmtNum(r.totalBags)} total — topsoil ${fmtNum(r.topsoilBags)}, compost ${fmtNum(r.compostBags)}, aeration ${fmtNum(r.aerationBags)}`,
          `Estimated cost: ${fmtUSD(r.bagCost)} bagged / ${fmtUSD(r.bulkCost)} bulk`,
        ],
      },
    };
  },
  fields: [
    { key: "bedShape", kind: "select", label: "Bed shape", hint: "Rectangular beds use inside length × width; round beds (corrugated metal, fabric) use inside diameter.", options: [{ value: "rect", label: "Rectangular" }, { value: "circle", label: "Round" }], defaults: "rect" },
    { key: "bedCount", kind: "number", label: "Number of beds", hint: "How many identical beds you’re filling. For beds of different sizes, run the calculator per size and add the results.", defaults: 2, unitLabel: "beds", positive: true, max: { us: 60, metric: 60 } },
    { key: "length", kind: "number", label: "Inside length", hint: "Inside edge to inside edge — not the outer frame.", defaults: { us: 8, metric: 2.4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 200, metric: 60 }, hideWhen: (s) => s.options.bedShape !== "rect" },
    { key: "width", kind: "number", label: "Inside width", hint: "Inside measurement across the bed.", defaults: { us: 4, metric: 1.2 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 200, metric: 60 }, hideWhen: (s) => s.options.bedShape !== "rect" },
    { key: "diameter", kind: "number", label: "Inside diameter", hint: "Across the center of the round bed.", defaults: { us: 3, metric: 0.9 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 50, metric: 15 }, hideWhen: (s) => s.options.bedShape !== "circle" },
    { key: "depth", kind: "number", label: "Soil depth", hint: "Depth of soil in the bed. 6–12 in suits most vegetables; deeper beds can be filled with logs/branches at the bottom to save soil.", defaults: { us: 8, metric: 20 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, chips: { us: [6, 8, 12], metric: [15, 20, 30] }, max: { us: 48, metric: 120 } },
    { key: "mixMode", kind: "select", label: "Soil mix", hint: "The standard blend is 60% topsoil, 30% compost, 10% aeration material. Choose Custom to set your own percentages.", options: [{ value: "standard", label: "Standard 60/30/10 mix" }, { value: "custom", label: "Custom mix (enter %)" }], defaults: "standard" },
    { key: "topsoilPct", kind: "number", label: "Topsoil", hint: "Base of the mix — structure, minerals, and water retention.", defaults: 60, unitLabel: "% of mix", suffix: "%", positive: false, max: { us: 100, metric: 100 }, hideWhen: (s) => s.options.mixMode !== "custom" },
    { key: "compostPct", kind: "number", label: "Compost", hint: "Nutrients and biology. 20–40% is typical; more isn’t always better.", defaults: 30, unitLabel: "% of mix", suffix: "%", positive: false, max: { us: 100, metric: 100 }, hideWhen: (s) => s.options.mixMode !== "custom" },
    { key: "aerationPct", kind: "number", label: "Aeration material", hint: "Perlite, vermiculite, or coarse sand keeps the mix draining and light.", defaults: 10, unitLabel: "% of mix", suffix: "%", positive: false, max: { us: 100, metric: 100 }, hideWhen: (s) => s.options.mixMode !== "custom" },
    { key: "bagSize", kind: "number", label: "Bag size", hint: "Volume of the bags you’ll buy — 1.5 and 2 cu ft are common in the US; 40 L in metric shops.", defaults: { us: 1.5, metric: 40 }, unitLabel: { us: "cu ft per bag", metric: "L per bag" }, suffix: { us: "ft³", metric: "L" }, max: { us: 100, metric: 3000 } },
    { key: "bagPrice", kind: "number", label: "Average bag price", hint: "Blended average across your three materials (compost and amendments often cost more per bag than topsoil).", defaults: 6, unitLabel: "$ per bag", suffix: "$", max: { us: 200, metric: 200 } },
    { key: "bulkPrice", kind: "number", label: "Bulk price (alternative)", hint: "Delivered blended soil per cubic yard — some soil yards sell raised-bed mix ready-mixed.", defaults: { us: 45, metric: 59 }, unitLabel: { us: "$ per cu yd", metric: "$ per m³" }, suffix: { us: "$/yd³", metric: "$/m³" }, max: { us: 5000, metric: 5000 } },
  ],
  crossValidate: (numbers, options) => {
    if (options.mixMode !== "custom") return [];
    const sum = (numbers.topsoilPct ?? 0) + (numbers.compostPct ?? 0) + (numbers.aerationPct ?? 0);
    if (Math.abs(sum - 100) > 0.001) {
      return [{ key: "topsoilPct", message: `The three percentages must add up to 100% — they currently add up to ${fmtNum(sum)}%.` }];
    }
    return [];
  },
};
