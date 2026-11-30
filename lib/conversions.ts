// Unit-conversion helpers shared by the calculator engines.
// Factors are exact definitions (international yard/pound agreement), so
// converting between US and metric display never loses accuracy.

export const FT_TO_M = 0.3048;
export const IN_TO_CM = 2.54;
export const LB_TO_KG = 0.45359237;
export const YD3_TO_M3 = 0.764554857984; // 0.9144^3
export const GAL_TO_L = 3.785411784;
export const SHORT_TON_TO_T = 0.90718474;
export const FT3_TO_M3 = 0.028316846592;
/** 1 lb / 1,000 sq ft expressed as g / m² (453.592 g ÷ 92.903 m²). */
export const LB_PER_1000FT2_TO_G_PER_M2 = 4.8824;
/** 1 inch of water over 1 sq ft ≈ 0.623 gal. */
export const GAL_PER_SQFT_PER_INCH = 0.623;

export const ftToM = (ft: number) => ft * FT_TO_M;
export const mToFt = (m: number) => m / FT_TO_M;
export const inToCm = (i: number) => i * IN_TO_CM;
export const cmToIn = (cm: number) => cm / IN_TO_CM;
export const sqftToM2 = (s: number) => s * FT_TO_M * FT_TO_M;
export const m2ToSqft = (s: number) => s / (FT_TO_M * FT_TO_M);
export const ft3ToM3 = (v: number) => v * FT3_TO_M3;
export const m3ToFt3 = (v: number) => v / FT3_TO_M3;
export const yd3ToM3 = (v: number) => v * YD3_TO_M3;
export const m3ToYd3 = (v: number) => v / YD3_TO_M3;
export const lbToKg = (w: number) => w * LB_TO_KG;
export const kgToLb = (w: number) => w / LB_TO_KG;
export const galToL = (g: number) => g * GAL_TO_L;
export const lToGal = (l: number) => l / GAL_TO_L;
export const shortTonToT = (t: number) => t * SHORT_TON_TO_T;
export const tToShortTon = (t: number) => t / SHORT_TON_TO_T;

/** Density in short tons / yd³ → metric tonnes / m³. */
export function densityTonPerYd3ToTPerM3(d: number): number {
  return (d * SHORT_TON_TO_T) / YD3_TO_M3;
}

/** Density in metric tonnes / m³ → short tons / yd³. */
export function densityTPerM3ToTonPerYd3(d: number): number {
  return (d * YD3_TO_M3) / SHORT_TON_TO_T;
}
