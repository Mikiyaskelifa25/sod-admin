// Irrigation engine: emitter/head count × flow × schedule → total flow,
// water per session/week/month, depth-per-week equivalent, and running cost.
//
// Water needs depend on climate, soil, plant type, and local watering
// restrictions — the notes on the page say so explicitly.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import { ft3ToM3, galToL, m2ToSqft, sqftToM2 } from "../conversions.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 40, width: 25, diameter: 20, area: 1000, emitterCount: 60, flow: 1, minutes: 30, sessions: 3, waterPrice: 5 },
  options: { shape: "rect", irrigationType: "drip" },
};

interface IrrResult {
  area: number;
  totalFlow: number; // gph (us) or L/h (metric)
  perSession: number; // gal (us) or L (metric)
  perWeek: number;
  perMonth: number; // gal (us) or m³? keep gal/L ×4.33
  depthPerWeek: number; // inches (us) or mm (metric)
  monthlyCost: number;
}

function computeIrr(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): IrrResult {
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
  const totalFlow = values.emitterCount * values.flow;
  const perSession = us ? (totalFlow * values.minutes) / 60 : (totalFlow * values.minutes) / 60;
  const perWeek = perSession * values.sessions;
  const depthPerWeek = us ? perWeek / (area * 0.623) : perWeek / area; // in / mm
  const perMonth = perWeek * 4.33;
  const monthlyCost = us
    ? (perMonth / 1000) * values.waterPrice // $ per 1,000 gal
    : (perMonth / 1000) * values.waterPrice; // L → m³, × $ per m³
  return { area, totalFlow, perSession, perWeek, perMonth, depthPerWeek, monthlyCost };
}

export function exampleSteps() {
  const r = computeIrr(EXAMPLE.values, EXAMPLE.options, "us");
  return [
    { step: "Lawn area", calc: "40 × 25", result: `${fmtNum(r.area)} sq ft` },
    { step: "Total flow rate", calc: "60 emitters × 1 gph", result: `${fmtNum(r.totalFlow)} gph` },
    { step: "Water per session (30 min)", calc: "60 × 30 ÷ 60", result: `${fmtNum(r.perSession)} gal` },
    { step: "Water per week (3 sessions)", calc: `${fmtNum(r.perSession)} × 3`, result: `${fmtNum(r.perWeek)} gal` },
    { step: "Depth equivalent", calc: `${fmtNum(r.perWeek)} ÷ (1,000 × 0.623)`, result: `${fmtNum(r.depthPerWeek)} in/week` },
    { step: "Monthly cost at $5 per 1,000 gal", calc: `${fmtNum(r.perWeek)} × 4.33 ÷ 1,000 × $5`, result: fmtUSD(r.monthlyCost), total: true },
  ];
}

export const irrigationEngine: CalcEngine = {
  id: "irrigation",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeIrr(values, options, unit);
    const flowUnit = us ? "gph" : "L/h";
    const volUnit = us ? "gal" : "L";
    const depthUnit = us ? "in/week" : "mm/week";
    const typeLabel =
      options.irrigationType === "sprinkler"
        ? "Sprinkler heads"
        : options.irrigationType === "micro-spray"
          ? "Micro-sprays"
          : "Drip emitters";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Irrigation output",
        rows: [
          { item: `${typeLabel} — total flow`, detail: `${fmtNum(values.emitterCount)} × ${fmtNum(values.flow)} ${flowUnit}`, quantity: `${fmtNum(r.totalFlow)} ${flowUnit}` },
          { item: "Water per session", detail: `${fmtNum(values.minutes)} minutes per run`, quantity: `${fmtNum(r.perSession)} ${volUnit}` },
          { item: "Water per week", detail: `${fmtNum(values.sessions)} sessions per week`, quantity: `${fmtNum(r.perWeek)} ${volUnit}` },
          { item: "Depth equivalent", detail: "How deep the weekly water would sit if spread evenly", quantity: `${fmtNum(r.depthPerWeek)} ${depthUnit}` },
          { item: "Monthly usage", detail: "Weekly volume × 4.33 weeks", quantity: `${fmtNum(r.perMonth)} ${volUnit}` },
        ],
        note: `At ${fmtUSD(values.waterPrice)} per 1,000 ${us ? "gal" : "m³"} — editable — this schedule costs about ${fmtUSD(r.monthlyCost)} per month in water.`,
      },
    ];

    return {
      headline: {
        value: fmtNum(r.perWeek),
        unit: `${volUnit}/week`,
        caption: `≈ ${fmtNum(r.depthPerWeek)} ${depthUnit} across ${fmtNum(r.area)} ${us ? "sq ft" : "m²"}`,
      },
      stats: [
        { label: "Area irrigated", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Shape selection × dimensions" },
        { label: "Total flow rate", value: fmtNum(r.totalFlow), unit: flowUnit, sub: `${fmtNum(values.emitterCount)} × ${fmtNum(values.flow)} ${flowUnit}` },
        { label: "Water per session", value: fmtNum(r.perSession), unit: volUnit, sub: `${fmtNum(values.minutes)} minutes × ${fmtNum(values.sessions)}/week` },
        { label: "Monthly water cost", value: fmtUSD(r.monthlyCost), unit: "per month", sub: `${fmtNum(r.perMonth)} ${volUnit} at ${fmtUSD(values.waterPrice)}/1,000 ${us ? "gal" : "m³"}` },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Monthly water cost", note: `${fmtNum(r.perMonth)} ${volUnit} × ${fmtUSD(values.waterPrice)} per 1,000 ${us ? "gal" : "m³"}`, amount: r.monthlyCost },
        ],
        total: r.monthlyCost,
        note: "Water prices vary by utility and tier — enter your own rate from the bill for a personal number.",
      },
      notes: [
        "Water requirements depend on climate, soil type, plant type, season, and local watering restrictions — there is no universal schedule. The depth-per-week figure lets you compare your schedule against what your plants actually need.",
        "A common starting point for established lawns in temperate climates is about 1–1.5 in of water per week including rainfall; drip-irrigated beds run on plant-specific schedules instead. Verify with your local extension service or water utility.",
        "Deep, infrequent watering grows deeper roots than daily short bursts. Check soil moisture a few inches down before running the system, and inspect emitters/heads regularly — a clogged emitter delivers zero of the calculated volume.",
      ],
      summary: {
        tool: "Irrigation",
        headline: `${fmtNum(r.perWeek)} ${volUnit}/week (≈ ${fmtNum(r.depthPerWeek)} ${depthUnit})`,
        lines: [
          `Area: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} · ${fmtNum(values.emitterCount)} × ${fmtNum(values.flow)} ${flowUnit}`,
          `Schedule: ${fmtNum(values.minutes)} min × ${fmtNum(values.sessions)}/week → ${fmtNum(r.perSession)} ${volUnit} per session`,
          `Monthly: ≈ ${fmtNum(r.perMonth)} ${volUnit} ≈ ${fmtUSD(r.monthlyCost)} in water`,
        ],
      },
    };
  },
  fields: [
    { key: "shape", kind: "select", label: "Area shape", hint: "Rectangle uses length × width; circle uses diameter; custom lets you enter the measured area directly.", options: [{ value: "rect", label: "Rectangle" }, { value: "circle", label: "Circle" }, { value: "custom", label: "Custom area (enter sq ft)" }], defaults: "rect" },
    { key: "length", kind: "number", label: "Area length", hint: "Longest side of the irrigated area.", defaults: { us: 40, metric: 12 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "width", kind: "number", label: "Area width", hint: "Shorter side, perpendicular to the length.", defaults: { us: 25, metric: 7.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 }, hideWhen: (s) => s.options.shape !== "rect" },
    { key: "diameter", kind: "number", label: "Diameter", hint: "Full width of the circular area across its center.", defaults: { us: 20, metric: 6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 5000, metric: 1500 }, hideWhen: (s) => s.options.shape !== "circle" },
    { key: "area", kind: "number", label: "Irrigated area", hint: "Total area the system covers.", defaults: { us: 1000, metric: 95 }, unitLabel: { us: "sq ft", metric: "m²" }, suffix: { us: "sq ft", metric: "m²" }, max: { us: 1000000, metric: 100000 }, hideWhen: (s) => s.options.shape !== "custom" },
    { key: "irrigationType", kind: "select", label: "Irrigation type", hint: "Labels your output and sets expectations for typical flow rates — the flow field stays editable.", options: [{ value: "drip", label: "Drip emitters" }, { value: "micro-spray", label: "Micro-sprays" }, { value: "sprinkler", label: "Sprinkler heads" }], defaults: "drip" },
    { key: "emitterCount", kind: "number", label: "Number of emitters", hint: "Count your drip emitters, micro-sprays, or heads on the zone. If planning from scratch: drip beds often run 1 emitter per plant, and spray lawns often fit 1 head per 200–400 sq ft — plan zones with your supplier.", defaults: 60, unitLabel: "emitters", suffix: "pcs", max: { us: 20000, metric: 20000 } },
    { key: "flow", kind: "number", label: "Flow per emitter", hint: "Per-emitter output: drip emitters commonly run 0.5–2 gph, micro-sprays more, sprinkler heads considerably more — check your product specs.", defaults: { us: 1, metric: 3.8 }, unitLabel: { us: "gallons per hour", metric: "liters per hour" }, suffix: { us: "gph", metric: "L/h" }, max: { us: 500, metric: 2000 } },
    { key: "minutes", kind: "number", label: "Watering duration", hint: "Minutes per watering session.", defaults: 30, unitLabel: "minutes", suffix: "min", max: { us: 1440, metric: 1440 } },
    { key: "sessions", kind: "number", label: "Sessions per week", hint: "How many times per week the zone runs. Deep and infrequent beats constant short bursts for most plants.", defaults: 3, unitLabel: "sessions", suffix: "×", max: { us: 21, metric: 21 } },
    { key: "waterPrice", kind: "number", label: "Water price", hint: "From your utility bill — price per 1,000 gallons (per m³ in metric), including sewer fees if your utility charges them on irrigation.", defaults: { us: 5, metric: 1.32 }, unitLabel: { us: "$ per 1,000 gal", metric: "$ per m³" }, suffix: { us: "$/kgal", metric: "$/m³" }, max: { us: 100, metric: 30 } },
  ],
};

// Re-exported helpers are exercised by the unit tests (unit consistency).
export const _internals = { sqftToM2, m2ToSqft, ft3ToM3, galToL };
