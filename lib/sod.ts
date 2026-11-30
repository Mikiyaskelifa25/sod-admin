// Pure sod-estimation logic. No React, no DOM — safe to unit-test and reuse.
//
// Formulas (documented in the page's "How the calculation works" section):
//   area              = length × width + additionalArea
//   orderArea         = area × (1 + wastePct / 100)
//   pallets           = ceil(orderArea / coverage)
//   palletCoverage    = pallets × coverage
//   materialCost      = orderArea × price
//   installationCost  = professional ? orderArea × rate : 0
//   totalCost         = materialCost + installationCost
//
// Material and installation costs always use the ORDERED area (including the
// waste allowance) — never the measured area or the full pallet coverage.

export type InstallationMode = "diy" | "professional";

export interface SodInputValues {
  length: number;
  width: number;
  additionalArea: number;
  wastePct: number;
  coverage: number;
  price: number;
  rate: number;
  installation: InstallationMode;
}

export interface SodEstimate {
  area: number;
  orderArea: number;
  pallets: number;
  palletCoverage: number;
  materialCost: number;
  installationCost: number;
  totalCost: number;
  /** Material-only + professional labor — shown in the comparison cards. */
  installedTotal: number;
}

export function computeSodEstimate(values: SodInputValues): SodEstimate {
  const area = values.length * values.width + values.additionalArea;
  const orderArea = area * (1 + values.wastePct / 100);
  const pallets = Math.ceil(orderArea / values.coverage);
  const palletCoverage = pallets * values.coverage;
  // Defensive: a missing rate (e.g. DIY mode, where the field is hidden) must
  // never turn costs into NaN.
  const rate = values.rate ?? 0;
  const materialCost = orderArea * values.price;
  const installationCost =
    values.installation === "professional" ? orderArea * rate : 0;
  const totalCost = materialCost + installationCost;
  const installedTotal = materialCost + orderArea * rate;

  return {
    area,
    orderArea,
    pallets,
    palletCoverage,
    materialCost,
    installationCost,
    totalCost,
    installedTotal,
  };
}

export type ParseResult =
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "ok"; value: number };

/** Parses user input: trims whitespace, accepts thousands separators. */
export function parseNumber(raw: string): ParseResult {
  const trimmed = raw.trim().replace(/,/g, "");
  if (trimmed === "") return { status: "empty" };
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { status: "invalid" };
  return { status: "ok", value };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** "$660" for whole dollars, "$1,930.50" when cents are present. */
export function formatUSD(n: number): string {
  const rounded = round2(n);
  return rounded.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: rounded % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

/** Thousands separators, up to 2 decimals: "1,100", "1,552.5". */
export function formatNumber(n: number): string {
  return round2(n).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/** The page's worked-example defaults (also the calculator's initial state). */
export const DEFAULT_INPUTS: SodInputValues = {
  length: 40,
  width: 25,
  additionalArea: 0,
  wastePct: 10,
  coverage: 450,
  price: 0.6,
  rate: 1.3,
  installation: "professional",
};
