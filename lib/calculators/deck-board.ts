// Deck board engine: deck boards from board width + gap + length, joists
// from spacing, fastener estimate, waste, and lumber costs.
//
// Assumptions (documented on the page): boards run parallel to the deck
// length, joists span the deck width, screws are 2 per board per joist.

import { ceilQty, fmtNum, fmtUSD } from "../format.ts";
import type {
  BreakdownGroup,
  CalcEngine,
  CalcOutput,
  UnitSystem,
} from "../calculator-types";

export const EXAMPLE = {
  values: { length: 16, width: 12, boardWidth: 5.5, gap: 0.25, boardLength: 16, joistSpacing: 16, joistBoardLength: 12, waste: 10, screwsPerBox: 350, deckPrice: 2.5, joistPrice: 1.8, boxPrice: 35 },
  options: {},
};

interface DeckResult {
  area: number; // sq ft (us) or m² (metric)
  rows: number;
  boards: number;
  linear: number; // ft (us) or m (metric)
  joists: number;
  joistBoards: number;
  screws: number;
  boxes: number;
  deckCost: number;
  joistCost: number;
  fastenerCost: number;
  total: number;
}

function computeDeck(
  values: Record<string, number>,
  options: Record<string, string>,
  unit: UnitSystem,
): DeckResult {
  const us = unit === "us";
  if (us) {
    const area = values.length * values.width;
    const rows = ceilQty(values.width * 12 / (values.boardWidth + values.gap));
    const linear = rows * values.length * (1 + values.waste / 100);
    const boards = ceilQty(linear / values.boardLength);
    const joists = ceilQty((values.length * 12) / values.joistSpacing) + 1;
    const joistBoards = ceilQty((joists * values.width) / values.joistBoardLength);
    const screws = rows * joists * 2;
    const boxes = ceilQty(screws / values.screwsPerBox);
    const deckCost = linear * values.deckPrice;
    const joistCost = joists * values.width * values.joistPrice;
    const fastenerCost = boxes * values.boxPrice;
    return { area, rows, boards, linear, joists, joistBoards, screws, boxes, deckCost, joistCost, fastenerCost, total: deckCost + joistCost + fastenerCost };
  }
  const area = values.length * values.width;
  const rows = ceilQty((values.width * 100) / (values.boardWidth + values.gap));
  const linear = rows * values.length * (1 + values.waste / 100);
  const boards = ceilQty(linear / values.boardLength);
  const joists = ceilQty((values.length * 100) / values.joistSpacing) + 1;
  const joistBoards = ceilQty((joists * values.width) / values.joistBoardLength);
  const screws = rows * joists * 2;
  const boxes = ceilQty(screws / values.screwsPerBox);
  const deckCost = linear * values.deckPrice;
  const joistCost = joists * values.width * values.joistPrice;
  const fastenerCost = boxes * values.boxPrice;
  return { area, rows, boards, linear, joists, joistBoards, screws, boxes, deckCost, joistCost, fastenerCost, total: deckCost + joistCost + fastenerCost };
}

export function exampleSteps() {
  const r = computeDeck(EXAMPLE.values, EXAMPLE.options, "us");
  const rowsPlain = Math.ceil((12 * 12) / (5.5 + 0.25));
  return [
    { step: "Deck area", calc: "16 × 12", result: `${fmtNum(r.area)} sq ft` },
    { step: "Board rows across the width", calc: "ceil(144 ÷ (5.5 + 0.25))", result: `${fmtNum(rowsPlain)} rows` },
    { step: "Linear footage incl. 10% waste", calc: `${fmtNum(rowsPlain)} × 16 × 1.10`, result: `${fmtNum(r.linear)} lf` },
    { step: "Deck boards (16 ft)", calc: `ceil(${fmtNum(r.linear)} ÷ 16)`, result: `${fmtNum(r.boards)} boards` },
    { step: "Joists at 16 in spacing", calc: "ceil(16 × 12 ÷ 16) + 1", result: `${fmtNum(r.joists)} joists → ${fmtNum(r.joistBoards)} × 12 ft boards` },
    { step: "Screws (2 per board per joist)", calc: `${fmtNum(rowsPlain)} × ${fmtNum(r.joists)} × 2`, result: `${fmtNum(r.screws)} screws → ${fmtNum(r.boxes)} boxes` },
    { step: "Estimated lumber cost", calc: `decking + joists + fasteners`, result: fmtUSD(r.total), total: true },
  ];
}

export const deckBoardEngine: CalcEngine = {
  id: "deck-board",
  compute(values, options, unit): CalcOutput {
    const us = unit === "us";
    const r = computeDeck(values, options, unit);
    const lenUnit = us ? "ft" : "m";

    const breakdown: BreakdownGroup[] = [
      {
        title: "Deck lumber shopping list",
        rows: [
          { item: "Deck boards", detail: `${fmtNum(values.boardWidth)} ${us ? "in" : "cm"} wide with ${fmtNum(values.gap)} ${us ? "in" : "cm"} gaps, ${fmtNum(values.boardLength)} ${lenUnit} boards, ${fmtNum(values.waste)}% waste`, quantity: `${fmtNum(r.boards)} boards` },
          { item: "Joists", detail: `${fmtNum(values.joistSpacing)} ${us ? "in" : "cm"} spacing across the ${fmtNum(values.length)} ${lenUnit} length`, quantity: `${fmtNum(r.joists)} joists → ${fmtNum(r.joistBoards)} × ${fmtNum(values.joistBoardLength)} ${lenUnit} boards` },
          { item: "Fasteners", detail: `2 screws per board per joist — ${fmtNum(values.screwsPerBox)} screws per box`, quantity: `${fmtNum(r.screws)} screws → ${fmtNum(r.boxes)} boxes` },
          { item: "Framing beyond joists", detail: "Beams, ledger, rim/border boards, stairs, and railing framing are separate", quantity: "Not included" },
        ],
        note: "This estimate covers the deck surface and its joists only — posts, footings, beams, ledger, railing, and stairs need their own takeoff (see the concrete calculator for footings).",
      },
    ];

    return {
      headline: {
        value: fmtNum(r.boards),
        unit: "boards",
        caption: `${fmtNum(values.boardLength)} ${lenUnit} deck boards (${fmtNum(r.linear)} ${us ? "lf" : "m"} incl. ${fmtNum(values.waste)}% waste)`,
      },
      stats: [
        { label: "Deck area", value: fmtNum(r.area), unit: us ? "sq ft" : "m²", sub: "Length × width" },
        { label: "Deck boards", value: fmtNum(r.boards), unit: "boards", sub: `${fmtNum(r.rows)} rows × ${fmtNum(values.length)} ${lenUnit} + waste` },
        { label: "Joists", value: fmtNum(r.joists), unit: "joists", sub: `${fmtNum(values.joistSpacing)} ${us ? "in" : "cm"} spacing → ${fmtNum(r.joistBoards)} boards` },
        { label: "Fasteners", value: fmtNum(r.screws), unit: "screws", sub: `2 per board per joist → ${fmtNum(r.boxes)} boxes` },
      ],
      breakdown,
      costs: {
        lines: [
          { label: "Decking", note: `${fmtNum(r.linear)} ${us ? "lf" : "m"} × ${fmtUSD(values.deckPrice)}/${us ? "lf" : "m"}`, amount: r.deckCost },
          { label: "Joist lumber", note: `${fmtNum(r.joists)} × ${fmtNum(values.width)} ${lenUnit} × ${fmtUSD(values.joistPrice)}/${us ? "lf" : "m"}`, amount: r.joistCost },
          { label: "Fasteners", note: `${fmtNum(r.boxes)} boxes × ${fmtUSD(values.boxPrice)}`, amount: r.fastenerCost },
        ],
        total: r.total,
        note: "Prices are editable planning figures — pressure-treated decking runs far below composite. Structural framing, footings, and railing are extra; follow local building codes and permits.",
      },
      notes: [
        "Assumptions: boards run parallel to the deck length, joists span the deck width, and each board gets two screws at every joist it crosses. Diagonal layouts, picture frames, and multi-level decks change the math.",
        "Joist spacing of 16 in on center is standard for most wood decking; composite and 5/4 boards often require 12 in — follow the decking manufacturer’s span tables, not a calculator.",
        "Leave gaps between boards: wet pressure-treated boards shrink roughly 1/8–1/4 in as they dry; kiln-dried and composite boards need the gap for drainage from day one.",
      ],
      summary: {
        tool: "Deck boards",
        headline: `${fmtNum(r.boards)} deck boards + ${fmtNum(r.joistBoards)} joist boards (${fmtNum(r.area)} ${us ? "sq ft" : "m²"} deck)`,
        lines: [
          `Deck: ${fmtNum(r.area)} ${us ? "sq ft" : "m²"} · boards ${fmtNum(r.boards)} × ${fmtNum(values.boardLength)} ${lenUnit} (${fmtNum(r.linear)} ${us ? "lf" : "m"} incl. ${fmtNum(values.waste)}% waste)`,
          `Joists: ${fmtNum(r.joists)} at ${fmtNum(values.joistSpacing)} ${us ? "in" : "cm"} → ${fmtNum(r.joistBoards)} boards`,
          `Fasteners: ${fmtNum(r.screws)} screws → ${fmtNum(r.boxes)} boxes`,
          `Estimated lumber: ${fmtUSD(r.total)} (excl. framing, railing, footings)`,
        ],
      },
    };
  },
  fields: [
    { key: "length", kind: "number", label: "Deck length", hint: "Longest side — boards are assumed to run this direction.", defaults: { us: 16, metric: 5 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 500, metric: 150 } },
    { key: "width", kind: "number", label: "Deck width", hint: "Shorter side — joists span this direction.", defaults: { us: 12, metric: 3.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 500, metric: 150 } },
    { key: "boardWidth", kind: "number", label: "Board width", hint: "Actual (not nominal) face width: a nominal 6 in board measures 5.5 in; nominal 140 mm ≈ 140 mm actual in metric sizing.", defaults: { us: 5.5, metric: 14 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, max: { us: 24, metric: 60 } },
    { key: "gap", kind: "number", label: "Gap between boards", hint: "Drainage/shrinkage gap: 1/8–1/4 in for lumber, more if boards are wet when installed. Composite brands specify their own.", defaults: { us: 0.25, metric: 0.5 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, positive: false, max: { us: 2, metric: 5 } },
    { key: "boardLength", kind: "number", label: "Board length", hint: "Length you buy decking in — butt joints land where boards end.", defaults: { us: 16, metric: 4.8 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 24, metric: 8 } },
    { key: "joistSpacing", kind: "number", label: "Joist spacing", hint: "On-center spacing: 16 in is standard for wood; composite often requires 12 in. Check the decking manufacturer’s table.", defaults: { us: 16, metric: 40 }, unitLabel: { us: "inches", metric: "cm" }, suffix: { us: "in", metric: "cm" }, chips: { us: [12, 16, 24], metric: [30, 40, 60] }, max: { us: 48, metric: 120 } },
    { key: "joistBoardLength", kind: "number", label: "Joist board length", hint: "Length joist lumber is purchased in.", defaults: { us: 12, metric: 3.6 }, unitLabel: { us: "feet", metric: "meters" }, suffix: { us: "ft", metric: "m" }, max: { us: 24, metric: 8 } },
    { key: "waste", kind: "number", label: "Waste allowance", hint: "Cuts, defects, and border boards. 10% suits simple rectangles; diagonals and picture frames need more.", defaults: 10, unitLabel: "%", suffix: "%", chips: { us: [5, 10, 15], metric: [5, 10, 15] }, max: { us: 50, metric: 50 } },
    { key: "screwsPerBox", kind: "number", label: "Fasteners per box", hint: "Screws (or hidden clips) per box — boxes commonly hold 225–500.", defaults: 350, unitLabel: "per box", suffix: "pcs", positive: true, max: { us: 5000, metric: 5000 } },
    { key: "deckPrice", kind: "number", label: "Decking price", hint: "Per linear foot (per meter in metric) — pressure-treated ≈ low single digits, composite multiples more.", defaults: { us: 2.5, metric: 8.5 }, unitLabel: { us: "$ per lf", metric: "$ per m" }, suffix: { us: "$/lf", metric: "$/m" }, max: { us: 200, metric: 700 } },
    { key: "joistPrice", kind: "number", label: "Joist lumber price", hint: "Per linear foot (per meter) of joist lumber (e.g. 2×8 treated).", defaults: { us: 1.8, metric: 6 }, unitLabel: { us: "$ per lf", metric: "$ per m" }, suffix: { us: "$/lf", metric: "$/m" }, max: { us: 100, metric: 350 } },
    { key: "boxPrice", kind: "number", label: "Fastener box price", hint: "Per box of screws or clips — stainless/coated fasteners cost more and last longer.", defaults: 35, unitLabel: "$ per box", suffix: "$", max: { us: 300, metric: 300 } },
  ],
};
