// Platform-wide unit tests: every calculation engine, unit conversions,
// parsing, and rounding. Run with: npm test
// (Node 24+ executes TypeScript via native type stripping)

import { computeSodEstimate, DEFAULT_INPUTS } from "../lib/sod.ts";
import { gravelEngine, EXAMPLE as GRAVEL_EX } from "../lib/calculators/gravel.ts";
import { mulchEngine, EXAMPLE as MULCH_EX } from "../lib/calculators/mulch.ts";
import { topsoilEngine, EXAMPLE as TOPSOIL_EX } from "../lib/calculators/topsoil.ts";
import {
  raisedBedSoilEngine,
  EXAMPLE as BED_EX,
} from "../lib/calculators/raised-bed-soil.ts";
import { grassSeedEngine, EXAMPLE as SEED_EX } from "../lib/calculators/grass-seed.ts";
import { concreteEngine, EXAMPLE as CONCRETE_EX } from "../lib/calculators/concrete.ts";
import { paverEngine, EXAMPLE as PAVER_EX } from "../lib/calculators/paver.ts";
import { compostEngine, EXAMPLE as COMPOST_EX } from "../lib/calculators/compost.ts";
import { fenceEngine, EXAMPLE as FENCE_EX } from "../lib/calculators/fence.ts";
import { deckBoardEngine, EXAMPLE as DECK_EX } from "../lib/calculators/deck-board.ts";
import { fertilizerEngine, EXAMPLE as FERT_EX } from "../lib/calculators/fertilizer.ts";
import { irrigationEngine, EXAMPLE as IRR_EX } from "../lib/calculators/irrigation.ts";
import {
  ftToM,
  ft3ToM3,
  densityTonPerYd3ToTPerM3,
  densityTPerM3ToTonPerYd3,
  yd3ToM3,
  m3ToYd3,
  LB_PER_1000FT2_TO_G_PER_M2,
  galToL,
} from "../lib/conversions.ts";
import { parseNumber, makeMessages } from "../lib/validation.ts";
import { ceilQty, fmtNum, fmtUSD } from "../lib/format.ts";

let failures = 0;
const TOL = 0.01;

function check(name: string, got: number, expected: number, tol = TOL) {
  if (Math.abs(got - expected) > tol) {
    failures++;
    console.log(`  ✗ ${name}: expected ${expected}, got ${got}`);
  }
}

function checkStr(name: string, got: string, expected: string) {
  if (got !== expected) {
    failures++;
    console.log(`  ✗ ${name}: expected "${expected}", got "${got}"`);
  }
}

function headline(output: { headline: { value: string } }): number {
  return Number(output.headline.value.replace(/,/g, ""));
}

function statValue(
  output: { stats: { label: string; value: string }[] },
  label: string,
): number {
  const stat = output.stats.find((s) => s.label === label);
  if (!stat) {
    failures++;
    console.log(`  ✗ missing stat "${label}"`);
    return NaN;
  }
  return Number(stat.value.replace(/,/g, ""));
}

function totalOf(output: { costs?: { total: number } }): number {
  if (!output.costs) {
    failures++;
    console.log("  ✗ missing costs block");
    return NaN;
  }
  return output.costs.total;
}

/* --------------------------- sod (regression) --------------------------- */

{
  const r = computeSodEstimate(DEFAULT_INPUTS);
  check("sod orderArea", r.orderArea, 1100);
  check("sod pallets", r.pallets, 3);
  check("sod totalCost", r.totalCost, 2090);
}

/* ------------------------------- gravel -------------------------------- */

{
  const out = gravelEngine.compute(GRAVEL_EX.values, GRAVEL_EX.options, "us");
  check("gravel area", statValue(out, "Covered area"), 200);
  check("gravel yd³ headline", headline(out), 2.716);
  check("gravel tons", statValue(out, "Estimated weight"), 3.802);
  check("gravel bags", statValue(out, "Bags (alternative)"), 147);
  check("gravel total", totalOf(out), 269.14);
}
{
  const out = gravelEngine.compute({ ...GRAVEL_EX.values, diameter: 14 }, { shape: "circle" }, "us");
  check("gravel circle area", statValue(out, "Covered area"), 153.94, 0.05);
  check("gravel circle bags", statValue(out, "Bags (alternative)"), 113);
}
{
  const out = gravelEngine.compute({ ...GRAVEL_EX.values, area: 300 }, { shape: "custom" }, "us");
  check("gravel custom total", totalOf(out), 373.70);
}
{
  // Unit consistency: same geometry in both systems must agree (ft³ ↔ m³).
  const sqft200ToM2 = 200 * ftToM(1) * ftToM(1); // exact
  const usOut = gravelEngine.compute(GRAVEL_EX.values, { shape: "custom" }, "us");
  const metricOut = gravelEngine.compute(
    {
      ...GRAVEL_EX.values,
      area: sqft200ToM2,
      depth: 4 * 2.54, // cm
      density: Number(densityTonPerYd3ToTPerM3(1.4).toFixed(4)), // 1.6603
      bagSize: 25,
      price: 60,
    },
    { shape: "custom" },
    "metric",
  );
  check(
    "gravel us ft³→m³ consistency",
    statValue(usOut, "Order volume") * ft3ToM3(1),
    2.0766,
    0.001,
  );
  check("gravel metric order m³", statValue(metricOut, "Order volume"), 2.0766, 0.005);
}

/* -------------------------------- mulch -------------------------------- */

{
  const out = mulchEngine.compute(MULCH_EX.values, MULCH_EX.options, "us");
  check("mulch volume", statValue(out, "Mulch volume"), 40);
  check("mulch yd³", headline(out), 1.481);
  check("mulch 2ft³ bags", statValue(out, "2 cu ft bags"), 20);
  check("mulch 3ft³ bags", statValue(out, "3 cu ft bags"), 14);
  check("mulch bag cost", totalOf(out), 90);
}
{
  const out = mulchEngine.compute({ ...MULCH_EX.values, diameter: 12 }, { shape: "circle", mulchType: "wood-chips" }, "us");
  check("mulch circle volume", statValue(out, "Mulch volume"), 28.27, 0.05);
}

/* ------------------------------- topsoil ------------------------------- */

{
  const out = topsoilEngine.compute(TOPSOIL_EX.values, TOPSOIL_EX.options, "us");
  check("topsoil order volume", statValue(out, "Order volume"), 366.67);
  check("topsoil yd³ headline", headline(out), 13.58);
  check("topsoil bags", statValue(out, "Bagged equivalent"), 367);
  check("topsoil weight", statValue(out, "Estimated weight"), 16.296);
  check("topsoil bulk cost", totalOf(out), 611.11);
}
{
  const out = topsoilEngine.compute({ ...TOPSOIL_EX.values, settling: 0 }, TOPSOIL_EX.options, "us");
  check("topsoil zero settling yd³", headline(out), 12.3457, 0.01);
}

/* --------------------------- raised bed soil --------------------------- */

{
  const out = raisedBedSoilEngine.compute(BED_EX.values, BED_EX.options, "us");
  check("bed per-bed volume", statValue(out, "Soil per bed"), 21.333);
  check("bed total yd³ headline", headline(out), 1.58);
  check("bed total bags", statValue(out, "Total bags"), 30);
  check("bed bag cost", totalOf(out), 180);
}
{
  // Custom mix 50/25/25
  const values = { ...BED_EX.values, topsoilPct: 50, compostPct: 25, aerationPct: 25 };
  const out = raisedBedSoilEngine.compute(values, { ...BED_EX.options, mixMode: "custom" }, "us");
  check("bed custom bags", statValue(out, "Total bags"), 31);
  const cv = raisedBedSoilEngine.crossValidate!(values, { mixMode: "custom" });
  check("bed custom crossValidate passes", cv.length, 0, 0);
  // Invalid mix 60/30/20 (sum 110) → error on topsoilPct
  const bad = { ...values, aerationPct: 20 };
  const cvBad = raisedBedSoilEngine.crossValidate!(bad, { mixMode: "custom" });
  check("bed mix sum error count", cvBad.length, 1, 0);
  if (cvBad[0]?.key !== "topsoilPct") {
    failures++;
    console.log("  ✗ bed mix sum error key");
  }
}
{
  const out = raisedBedSoilEngine.compute(
    { ...BED_EX.values, bedCount: 1, diameter: 3 },
    { bedShape: "circle", mixMode: "standard" },
    "us",
  );
  check("bed circle per-bed volume", statValue(out, "Soil per bed"), 4.712, 0.02);
}

/* ------------------------------ grass seed ----------------------------- */

{
  const out = grassSeedEngine.compute(SEED_EX.values, SEED_EX.options, "us");
  check("seed quantity", statValue(out, "Seed quantity"), 8.4);
  check("seed packages", statValue(out, "Packages to buy"), 2);
  check("seed cost", totalOf(out), 37.8);
}
{
  // Metric: 95 m² at 39 g/m², 5% waste → 3.88875 kg → 2 × 3 kg bags
  const out = grassSeedEngine.compute(
    { ...SEED_EX.values, area: 95, seedRate: 39, bagSize: 3, pricePerLb: 9.9 },
    { shape: "custom", mode: "new", species: "perennial-ryegrass" },
    "metric",
  );
  check("seed metric kg", statValue(out, "Seed quantity"), 3.889, 0.005);
  check("seed metric packages", statValue(out, "Packages to buy"), 2);
}

/* ------------------------------- concrete ------------------------------ */

{
  const out = concreteEngine.compute(CONCRETE_EX.values, CONCRETE_EX.options, "us");
  check("concrete formed volume", statValue(out, "Formed volume"), 66.667);
  check("concrete yd³ headline", headline(out), 2.593);
  check("concrete bags", statValue(out, "Bags needed"), 117);
  check("concrete bag total", totalOf(out), 760.5);
}
{
  const out = concreteEngine.compute(CONCRETE_EX.values, { projectType: "footings" }, "us");
  check("footings yd³", headline(out), 1.383, 0.01);
}
{
  const out = concreteEngine.compute(CONCRETE_EX.values, { projectType: "columns" }, "us");
  // 4 columns × π × (12/24 ft)² × 8 ft = 25.13 ft³; ordered = 26.39 ft³ = 0.977 yd³
  check("columns yd³", headline(out), 0.977, 0.01);
}
{
  const out = concreteEngine.compute(CONCRETE_EX.values, { projectType: "post-holes" }, "us");
  // 6 holes × π × 0.5² × 3 ft = 14.14 ft³; ordered = 14.84 ft³ = 0.55 yd³
  check("post holes yd³", headline(out), 0.55, 0.01);
  check("post holes bags", statValue(out, "Bags needed"), 25, 0);
}

/* -------------------------------- paver -------------------------------- */

{
  const out = paverEngine.compute(PAVER_EX.values, PAVER_EX.options, "us");
  check("paver count headline", headline(out), 159, 0);
  check("paver base yd³", statValue(out, "Gravel base"), 1.778);
  check("paver sand yd³", statValue(out, "Bedding sand"), 0.444);
  check("paver total", totalOf(out), 656.62);
}
{
  // Metric consistency: same geometry in cm → same count
  const out = paverEngine.compute(
    { ...PAVER_EX.values, length: 3.6, width: 3.6, paverLength: 30, paverWidth: 30, baseDepth: 10, sandDepth: 2.5 },
    PAVER_EX.options,
    "metric",
  );
  check("paver metric count", headline(out), 159, 0);
}

/* ------------------------------- compost ------------------------------- */

{
  const out = compostEngine.compute(COMPOST_EX.values, COMPOST_EX.options, "us");
  check("compost volume", statValue(out, "Compost volume"), 26.667);
  check("compost yd³ headline", headline(out), 0.988);
  check("compost bags", statValue(out, "Bags needed"), 18);
  check("compost bag cost", totalOf(out), 108);
}
{
  const out = compostEngine.compute(
    { ...COMPOST_EX.values, depth: 0.5 },
    { ...COMPOST_EX.options, application: "lawn" },
    "us",
  );
  check("compost lawn topdressing bags", statValue(out, "Bags needed"), 5);
}

/* -------------------------------- fence -------------------------------- */

{
  const out = fenceEngine.compute(FENCE_EX.values, FENCE_EX.options, "us");
  check("fence posts headline", headline(out), 16, 0);
  check("fence pickets", statValue(out, "Pickets"), 212, 0);
  check("fence rail boards", statValue(out, "Rail boards"), 40, 0);
  check("fence concrete", statValue(out, "Concrete bags"), 32, 0);
  check("fence total", totalOf(out), 1414);
}
{
  const out = fenceEngine.compute(
    { ...FENCE_EX.values, fenceLength: 30, postSpacing: 2.4, gateWidth: 1.2, picketWidth: 14, picketGap: 1, railBoardLength: 2.4 },
    FENCE_EX.options,
    "metric",
  );
  check("fence metric posts", headline(out), 16, 0);
  check("fence metric pickets", statValue(out, "Pickets"), 212, 0);
  check("fence metric rail boards", statValue(out, "Rail boards"), 40, 0);
}

/* ----------------------------- deck board ------------------------------ */

{
  const out = deckBoardEngine.compute(DECK_EX.values, DECK_EX.options, "us");
  check("deck boards headline", headline(out), 29, 0);
  check("deck joists", statValue(out, "Joists"), 13, 0);
  check("deck screws", statValue(out, "Fasteners"), 676, 0);
  check("deck total", totalOf(out), 1494.8);
}
{
  // Zero waste variant: linear = 26 × 16 = 416 ft → 26 boards exactly
  const out = deckBoardEngine.compute({ ...DECK_EX.values, waste: 0 }, DECK_EX.options, "us");
  check("deck zero-waste boards", headline(out), 26, 0);
}

/* ------------------------------ fertilizer ----------------------------- */

{
  const out = fertilizerEngine.compute(FERT_EX.values, FERT_EX.options, "us");
  check("fert product", statValue(out, "Product required"), 4.167, 0.005);
  check("fert bags", statValue(out, "Bags to buy"), 1, 0);
  check("fert cost", totalOf(out), 40);
}
{
  // 4,000 sq ft, 5 lb bags → 16.67 lb product → 4 bags
  const out = fertilizerEngine.compute(
    { ...FERT_EX.values, length: 80, width: 50, bagSize: 5 },
    FERT_EX.options,
    "us",
  );
  check("fert 4000sqft product", statValue(out, "Product required"), 16.667, 0.01);
  check("fert 4000sqft bags", statValue(out, "Bags to buy"), 4, 0);
  check("fert 4000sqft cost", totalOf(out), 160);
}
{
  const out = fertilizerEngine.compute(
    { ...FERT_EX.values, area: 95, nRate: 4.9, bagSize: 9 },
    { shape: "custom" },
    "metric",
  );
  check("fert metric kg", statValue(out, "Product required"), 1.939, 0.005);
}

/* ------------------------------ irrigation ----------------------------- */

{
  const out = irrigationEngine.compute(IRR_EX.values, IRR_EX.options, "us");
  check("irr total flow", statValue(out, "Total flow rate"), 60);
  check("irr per session", statValue(out, "Water per session"), 30);
  check("irr weekly headline", headline(out), 90);
  check("irr monthly cost", totalOf(out), 1.949, 0.01);
}
{
  const out = irrigationEngine.compute(
    { ...IRR_EX.values, area: 95, flow: 3.8, waterPrice: 1.32 },
    { shape: "custom", irrigationType: "sprinkler" },
    "metric",
  );
  check("irr metric per session L", statValue(out, "Water per session"), 114, 0.05);
  check("irr metric weekly L headline", headline(out), 342, 0.05);
}

/* --------------------------- conversions ------------------------------- */

{
  check("ftToM", ftToM(1), 0.3048, 1e-9);
  check("yd3ToM3", yd3ToM3(1), 0.764554857984, 1e-9);
  check("m3ToYd3 roundtrip", m3ToYd3(yd3ToM3(123)), 123, 1e-9);
  check("density us→metric 1.4", densityTonPerYd3ToTPerM3(1.4), 1.6603, 0.001);
  check("density metric→us roundtrip", densityTPerM3ToTonPerYd3(densityTonPerYd3ToTPerM3(1.4)), 1.4, 1e-6);
  check("lb/1000ft²→g/m²", LB_PER_1000FT2_TO_G_PER_M2, 4.8824, 0.001);
  check("galToL", galToL(1), 3.7854, 0.0005);
}

/* --------------------------- validation & format ----------------------- */

{
  checkStr("parse ok", String(parseNumber("1,200").status === "ok" && (parseNumber("1,200") as { value: number }).value), "1200");
  checkStr("parse empty", parseNumber("").status, "empty");
  checkStr("parse invalid", parseNumber("abc").status, "invalid");
  checkStr("parse Infinity invalid", parseNumber("Infinity").status, "invalid");
  checkStr("parse negative ok", String((parseNumber("-5") as { value: number }).value), "-5");

  const msgs = makeMessages({
    label: "lawn length",
    example: "40 ft",
    unitWord: "feet",
    positive: true,
    max: 10000,
  });
  if (!msgs.empty.includes("lawn length")) {
    failures++;
    console.log("  ✗ makeMessages empty text");
  }
  if (!msgs.max.includes("10,000")) {
    failures++;
    console.log("  ✗ makeMessages max text");
  }

  check("ceilQty epsilon high", ceilQty(3.0000000000004), 3, 0);
  check("ceilQty normal", ceilQty(13.2), 14, 0);
  checkStr("fmtUSD whole", fmtUSD(660), "$660");
  checkStr("fmtUSD cents", fmtUSD(1930.5000000001), "$1,930.50");
  checkStr("fmtNum decimal", fmtNum(1552.5), "1,552.5");
}

/* ------------------------------ summary -------------------------------- */

// Every engine must produce a project-summary payload (used by the
// project shopping list feature).
for (const [name, engine] of [
  ["gravel", gravelEngine],
  ["mulch", mulchEngine],
  ["topsoil", topsoilEngine],
  ["raised-bed-soil", raisedBedSoilEngine],
  ["grass-seed", grassSeedEngine],
  ["concrete", concreteEngine],
  ["paver", paverEngine],
  ["compost", compostEngine],
  ["fence", fenceEngine],
  ["deck-board", deckBoardEngine],
  ["fertilizer", fertilizerEngine],
  ["irrigation", irrigationEngine],
] as const) {
  const ex = {
    gravel: GRAVEL_EX,
    mulch: MULCH_EX,
    topsoil: TOPSOIL_EX,
    "raised-bed-soil": BED_EX,
    "grass-seed": SEED_EX,
    concrete: CONCRETE_EX,
    paver: PAVER_EX,
    compost: COMPOST_EX,
    fence: FENCE_EX,
    "deck-board": DECK_EX,
    fertilizer: FERT_EX,
    irrigation: IRR_EX,
  }[name];
  for (const unit of ["us", "metric"] as const) {
    const out = engine.compute(ex.values, ex.options, unit);
    if (!out.summary?.tool || out.summary.lines.length === 0) {
      failures++;
      console.log(`  ✗ ${name} (${unit}) missing summary payload`);
    }
    if (out.headline.value.includes("NaN") || JSON.stringify(out).includes(":NaN")) {
      failures++;
      console.log(`  ✗ ${name} (${unit}) produced NaN`);
    }
  }
}

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL TESTS PASSED");
process.exit(failures ? 1 : 0);
