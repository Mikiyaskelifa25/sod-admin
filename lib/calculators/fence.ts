// Fence engine: posts from run length and spacing, pickets from width + gap,
// rails, gate posts, concrete for post holes, waste, and lumber costs.
//
// Assumptions (documented on the page): straight wood fence runs, spacing
// measured center-to-center, one post at each end, two extra posts per gate,
// rails span everything except gate openings.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { fenceLength: 100, height: 6, postSpacing: 8, gateCount: 1, gateWidth: 4, picketWidth: 5.5, picketGap: 0.5, railBoardLength: 8, waste: 10, concreteBagsPerPost: 2, postPrice: 15, railPrice: 6, picketPrice: 3.5, bagPrice: 6 },
  options: { railLines: "3" },
};

interface FenceResult {
  posts: number;
  pickets: number;
  railLinear: number; // ft (us) or m (metric)
  railBoards: number;
  concreteBags: number;
  postCost: number;
  railCost: number;
  picketCost: number;
  concreteCost: number;
  total: number;
}

function computeFence(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): FenceResult {
  const us = unit === "us";
  const railLines = Number(options.railLines ?? "3");
  const gateOpen = values.gateCount * values.gateWidth;
  const picketRun = Math.max(0, values.fenceLength - gateOpen);
  const posts = ceilQty(values.fenceLength / values.postSpacing) + 1 + 2 * values.gateCount;
  const railLinear = us ? picketRun * railLines : picketRun * railLines;
  const railBoards = ceilQty((railLinear / values.railBoardLength) * (1 + values.waste / 100));
  const pickets = us
    ? ceilQty(((picketRun * 12) / (values.picketWidth + values.picketGap)) * (1 + values.waste / 100))
    : ceilQty(((picketRun * 100) / (values.picketWidth + values.picketGap)) * (1 + values.waste / 100));
  const concreteBags = ceilQty(posts * values.concreteBagsPerPost);
  const postCost = posts * values.postPrice;
  const railCost = railBoards * values.railPrice;
  const picketCost = pickets * values.picketPrice;
  const concreteCost = concreteBags * values.bagPrice;
  return { posts, pickets, railLinear, railBoards, concreteBags, postCost, railCost, picketCost, concreteCost, total: postCost + railCost + picketCost + concreteCost };
}

export function exampleSteps() {
  const r = computeFence(EXAMPLE.values, EXAMPLE.options, "us");
  const postsPlain = Math.ceil(100 / 8) + 1;
  return [
    { step: "Line posts", calc: "ceil(100 ÷ 8) + 1", result: `${fmtNum(postsPlain)} posts` },
    { step: "Add gate posts", calc: `${fmtNum(postsPlain)} + 2 × 1 gate`, result: `${fmtNum(r.posts)} posts` },
    { step: "Picket run (minus gate)", calc: "100 − 4", result: "96 ft" },
    { step: "Pickets incl. 10% waste", calc: "96 × 12 ÷ (5.5 + 0.5) × 1.10 → round up", result: `${fmtNum(r.pickets)} pickets` },
    { step: "Rail boards (3 rails, 8 ft boards)", calc: "ceil(96 × 3 ÷ 8 × 1.10)", result: `${fmtNum(r.railBoards)} boards` },
    { step: "Concrete for posts", calc: `${fmtNum(r.posts)} × 2 bags`, result: `${fmtNum(r.concreteBags)} bags` },
    { step: "Estimated material cost", calc: `posts + rails + pickets + concrete`, result: fmtUSD(r.total), total: true },
  ];
}

export const fenceEngine: CalcEngine = {
  id: "fence",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeFence(values, options, unit);
    const railLines = Number(options.railLines ?? "3");

    const breakdown: BreakdownGroup[] = [
      {
        title: "Fence shopping list",
        rows: [
          { item: "Posts", detail: `Line posts at ${fmtNum(values.postSpacing)} ${us ? "ft" : "m"} spacing + 2 per gate; waste not added — order spares instead`, quantity: `${fmtNum(r.posts)} posts` },
          { item: "Rails", detail: `${railLines} rail line${railLines === 1 ? "" : "s"} × ${fmtNum(values.railBoardLength)} ${us ? "ft" : "m"} boards, ${fmtNum(values.waste)}% waste`, quantity: `${fmtNum(r.railBoards)} boards` },
          { item: "Pickets", detail: `${fmtNum(values.picketWidth)} ${us ? "in" : "cm"} wide with ${fmtNum(values.picketGap)} ${us ? "in" : "cm"} gaps, ${fmtNum(values.waste)}% waste`, quantity: `${fmtNum(r.pickets)} pickets` },
          { item: "Concrete for posts", detail: `${fmtNum(values.concreteBagsPerPost)} bags per post (editable)`, quantity: `${fmtNum(r.concreteBags)} bags` },
          { item: "Gates & hardware", detail: `${fmtNum(values.gateCount)} gate${values.gateCount === 1 ? "" : "s"} × ${fmtNum(values.gateWidth)} ${us ? "ft" : "m"} — hinges, latch, and frame lumber are extra`, quantity: "Not included" },
        ],
        note: "Fasteners (screws or nails), post caps, and gravel for post bases are not itemized — budget a small allowance for them.",
      },
    ];

    return {
      headline: {
        value: fmtNum(r.posts),
        unit: "posts",
        caption: `plus ${fmtNum(r.pickets)} pickets and ${fmtNum(r.railBoards)} rail boards for ${fmtNum(values.fenceLength)} ${us ? "ft" : "m"} of fence`,
      },
      stats: [
        { label: "Posts", value: fmtNum(r.posts), unit: "posts", sub: `${fmtNum(values.postSpacing)} ${us ? "ft" : "m"} spacing + 2 per gate` },
        { label: "Pickets", value: fmtNum(r.pickets), unit: "pickets", sub: `${fmtNum(values.picketWidth)} ${us ? "in" : "cm"} + ${fmtNum(values.picketGap)} ${us ? "in" : "cm"} gap, ${fmtNum(values.waste)}% waste` },
        { label: "Rail boards", value: fmtNum(r.railBoards), unit: "boards", sub: `${railLines} rail line${railLines === 1 ? "" : "s"} × ${fmtNum(values.railBoardLength)} ${us ? "ft" : "m"}` },
        { label: "Concrete bags", value: fmtNum(r.concreteBags), unit: "bags", sub: `${fmtNum(values.concreteBagsPerPost)} per post` },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Posts", note: `${fmtNum(r.posts)} × ${fmtUSD(values.postPrice)}`, amount: r.postCost },
          { label: "Rails", note: `${fmtNum(r.railBoards)} × ${fmtUSD(values.railPrice)}`, amount: r.railCost },
          { label: "Pickets", note: `${fmtNum(r.pickets)} × ${fmtUSD(values.picketPrice)}`, amount: r.picketCost },
          { label: "Concrete", note: `${fmtNum(r.concreteBags)} × ${fmtUSD(values.bagPrice)}`, amount: r.concreteCost },
        ],
        total: r.total,
        note: "Lumber prices swing with region and treatment — enter your supplier’s prices. Gates, hardware, stain/sealer, and tool rental are additional.",
      },
      notes: [
        "Assumptions: straight runs of wood privacy-style fence; spacing measured center-to-center; one post at each end; two extra posts per gate; rails span everything except gate openings. Corners, slopes, and L-shaped runs need posts counted per segment.",
        "Post spacing of 6–8 ft is the common wood-fence range — tighter spacing means more posts but stiffer fence. Tall or high-wind fences benefit from the tighter end of that range.",
        "Check property lines, underground utilities, and local permit or height rules before buying anything. Height rules and allowed materials vary by jurisdiction.",
      ],
      summary: {
        tool: "Fence",
        headline: `${fmtNum(r.posts)} posts + ${fmtNum(r.pickets)} pickets + ${fmtNum(r.railBoards)} rail boards (${fmtNum(values.fenceLength)} ${us ? "ft" : "m"} run)`,
        lines: [
          `Run: ${fmtNum(values.fenceLength)} ${us ? "ft" : "m"} at ${fmtNum(values.height)} ${us ? "ft" : "m"} high, ${fmtNum(values.gateCount)} gate${values.gateCount === 1 ? "" : "s"}`,
          `Posts: ${fmtNum(r.posts)} · Pickets: ${fmtNum(r.pickets)} · Rail boards: ${fmtNum(r.railBoards)} · Concrete: ${fmtNum(r.concreteBags)} bags`,
          `Estimated materials: ${fmtUSD(r.total)} (excl. gates, hardware, fasteners, finish)`,
        ],
      },
    };
  },
  fields: [
    { key: "fenceLength", kind: "number", label: "Total fence length", hint: "Full run you’re building — for perimeters, add every side. Corner posts are covered by the end-post rule for most simple layouts.", defaults: { us: 100, metric: 30 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 10000, metric: 3000 } },
    { key: "height", kind: "number", label: "Fence height", hint: "Finished height above grade. Check local rules — many areas cap fences near 6 ft in front yards.", defaults: { us: 6, metric: 1.8 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 12, metric: 4 } },
    { key: "postSpacing", kind: "number", label: "Post spacing", hint: "Center-to-center distance between posts. 6–8 ft is typical for wood fences.", defaults: { us: 8, metric: 2.4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, chips: { us: [6, 7, 8], metric: [1.8, 2.1, 2.4] }, max: { us: 20, metric: 6 } },
    { key: "gateCount", kind: "number", label: "Number of gates", hint: "Each gate adds two posts in this estimate.", defaults: 1, unitLabel: "gates", positive: false, max: { us: 20, metric: 20 } },
    { key: "gateWidth", kind: "number", label: "Gate width", hint: "Clear opening per gate — subtracted from the picket run.", defaults: { us: 4, metric: 1.2 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 20, metric: 6 } },
    { key: "picketWidth", kind: "number", label: "Picket width", hint: "Face width of one picket — 5.5 in covers a nominal 6 in board.", defaults: { us: 5.5, metric: 14 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 24, metric: 60 } },
    { key: "picketGap", kind: "number", label: "Gap between pickets", hint: "Privacy fences use ~0–1/2 in gaps (boards shrink); spaced picket fences use 1–4 in.", defaults: { us: 0.5, metric: 1 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, positive: false, max: { us: 12, metric: 30 } },
    { key: "railLines", kind: "select", label: "Rail lines", hint: "Horizontal rails between posts. Two rails suit light/spaced fences; three rails stiffen privacy fences.", options: [{ value: "2", label: "2 rails per section" }, { value: "3", label: "3 rails per section" }], defaults: "3" },
    { key: "railBoardLength", kind: "number", label: "Rail board length", hint: "Length you buy rails in — 8 ft is standard; longer boards mean fewer butt joints.", defaults: { us: 8, metric: 2.4 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 24, metric: 8 } },
    { key: "waste", kind: "number", label: "Waste allowance", hint: "Extra pickets and rails for cuts, warping, and mistakes. 10% is a sensible default for lumber.", defaults: 10, unitLabel: "%", suffix: "%", chips: { us: [5, 10, 15], metric: [5, 10, 15] }, max: { us: 50, metric: 50 } },
    { key: "concreteBagsPerPost", kind: "number", label: "Concrete bags per post", hint: "Bags per hole: about 1–2 × 50-lb bags for a 4×4 post in a 12 in hole; more for deeper/wider holes.", defaults: 2, unitLabel: "bags per post", suffix: "bags", positive: false, max: { us: 10, metric: 10 } },
    { key: "postPrice", kind: "number", label: "Post price", hint: "Per post (e.g. 4×4 × 8 ft pressure-treated).", defaults: 15, unitLabel: "$ per post", suffix: "$", max: { us: 500, metric: 500 } },
    { key: "railPrice", kind: "number", label: "Rail board price", hint: "Per rail board (e.g. 2×4 × 8 ft).", defaults: 6, unitLabel: "$ per board", suffix: "$", max: { us: 200, metric: 200 } },
    { key: "picketPrice", kind: "number", label: "Picket price", hint: "Per picket (e.g. 1×6 × 6 ft).", defaults: 3.5, unitLabel: "$ per picket", suffix: "$", max: { us: 100, metric: 100 } },
    { key: "bagPrice", kind: "number", label: "Concrete bag price", hint: "Per bag of post-setting concrete mix.", defaults: 6, unitLabel: "$ per bag", suffix: "$", max: { us: 100, metric: 100 } },
  ],
};
