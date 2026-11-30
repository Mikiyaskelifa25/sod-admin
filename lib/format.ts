// Number formatting shared by every calculator engine.
// All engines format through these helpers so rounding behaves identically
// across the platform (round2 + epsilon-safe ceiling for purchase quantities).

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Thousands separators, up to `maxDecimals` decimals: "1,100", "1,552.5". */
export function fmtNum(n: number, maxDecimals: number = 2): string {
  return round2(n).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/** "$660" for whole dollars, "$1,930.50" when cents are present. */
export function fmtUSD(n: number): string {
  const rounded = round2(n);
  return rounded.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: rounded % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

/**
 * Ceiling for quantities that must be bought as whole units (bags, boards,
 * posts, pallets). The 1e-9 guard stops floating-point noise such as
 * 2.9999999999996 or 3.0000000000004 from producing the wrong whole number.
 */
export function ceilQty(n: number): number {
  if (!Number.isFinite(n)) return n;
  return Math.ceil(n - 1e-9);
}

export { round2 };
