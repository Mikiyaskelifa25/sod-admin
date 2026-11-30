// Unit tests for the sod estimation math.
// Run with: npm test   (Node 24+ executes TypeScript via native type stripping)

import {
  computeSodEstimate,
  formatNumber,
  formatUSD,
  parseNumber,
  DEFAULT_INPUTS,
  type SodInputValues,
} from "../lib/sod.ts";

interface Case {
  name: string;
  values: SodInputValues;
  expected: Omit<ReturnType<typeof computeSodEstimate>, never>;
}

const cases: Case[] = [
  {
    name: "DEFAULT (spec example)",
    values: { ...DEFAULT_INPUTS, installation: "professional" },
    expected: {
      area: 1000,
      orderArea: 1100,
      pallets: 3,
      palletCoverage: 1350,
      materialCost: 660,
      installationCost: 1430,
      totalCost: 2090,
      installedTotal: 2090,
    },
  },
  {
    name: "DIY mode",
    values: { ...DEFAULT_INPUTS, installation: "diy" },
    expected: {
      area: 1000,
      orderArea: 1100,
      pallets: 3,
      palletCoverage: 1350,
      materialCost: 660,
      installationCost: 0,
      totalCost: 660,
      installedTotal: 2090,
    },
  },
  {
    name: "DIY with rate omitted (defensive, no NaN)",
    values: { ...DEFAULT_INPUTS, installation: "diy", rate: undefined as unknown as number },
    expected: {
      area: 1000,
      orderArea: 1100,
      pallets: 3,
      palletCoverage: 1350,
      materialCost: 660,
      installationCost: 0,
      totalCost: 660,
      installedTotal: 660,
    },
  },
  {
    name: "Additional area 350 sq ft (L-shaped yard)",
    values: { ...DEFAULT_INPUTS, additionalArea: 350, installation: "professional" },
    expected: {
      area: 1350,
      orderArea: 1485,
      pallets: 4,
      palletCoverage: 1800,
      materialCost: 891,
      installationCost: 1930.5,
      totalCost: 2821.5,
      installedTotal: 2821.5,
    },
  },
  {
    name: "Zero waste",
    values: { ...DEFAULT_INPUTS, wastePct: 0, installation: "professional" },
    expected: {
      area: 1000,
      orderArea: 1000,
      pallets: 3,
      palletCoverage: 1350,
      materialCost: 600,
      installationCost: 1300,
      totalCost: 1900,
      installedTotal: 1900,
    },
  },
  {
    name: "Exact pallet fit (900 order area / 450 coverage → 2 pallets)",
    values: { length: 36, width: 25, additionalArea: 0, wastePct: 0, coverage: 450, price: 0.6, rate: 1.3, installation: "diy" },
    expected: {
      area: 900,
      orderArea: 900,
      pallets: 2,
      palletCoverage: 900,
      materialCost: 540,
      installationCost: 0,
      totalCost: 540,
      installedTotal: 1710,
    },
  },
  {
    name: "Decimals (40.5 x 25.3, 15% waste)",
    values: { length: 40.5, width: 25.3, additionalArea: 120, wastePct: 15, coverage: 500, price: 0.75, rate: 1.1, installation: "professional" },
    expected: {
      area: 1144.65,
      orderArea: 1316.3475,
      pallets: 3,
      palletCoverage: 1500,
      materialCost: 987.260625,
      installationCost: 1447.98225,
      totalCost: 2435.242875,
      installedTotal: 2435.242875,
    },
  },
  {
    name: "Large pallet coverage (700 sq ft)",
    values: { length: 50, width: 40, additionalArea: 0, wastePct: 5, coverage: 700, price: 0.5, rate: 1.0, installation: "professional" },
    expected: {
      area: 2000,
      orderArea: 2100,
      pallets: 3,
      palletCoverage: 2100,
      materialCost: 1050,
      installationCost: 2100,
      totalCost: 3150,
      installedTotal: 3150,
    },
  },
];

let failures = 0;
for (const c of cases) {
  const got = computeSodEstimate(c.values);
  for (const key of Object.keys(c.expected) as (keyof typeof c.expected)[]) {
    const expectedValue = c.expected[key];
    if (Math.abs(got[key] - expectedValue) >= 0.0001) {
      failures++;
      console.log(`  ✗ ${c.name} — ${key}: expected ${expectedValue}, got ${got[key]}`);
    }
  }
  console.log(
    `${failures ? "…" : "✓"} ${c.name}: area=${got.area} order=${got.orderArea} pallets=${got.pallets} cover=${got.palletCoverage} mat=${got.materialCost} inst=${got.installationCost} total=${got.totalCost}`,
  );
}

// Formatter spot checks (floating-point noise must round away)
const formatterChecks: [number, string][] = [
  [1430.0000000000002, "$1,430"],
  [0.6, "$0.60"],
  [1930.5000000000005, "$1,930.50"],
  [2821.5000000000005, "$2,821.50"],
  [0, "$0"],
];
for (const [input, expected] of formatterChecks) {
  const got = formatUSD(input);
  if (got !== expected) {
    failures++;
    console.log(`  ✗ formatUSD(${input}): expected "${expected}", got "${got}"`);
  }
}
const numberChecks: [number, string][] = [
  [1485.0000000000002, "1,485"],
  [1552.5, "1,552.5"],
  [1000, "1,000"],
];
for (const [input, expected] of numberChecks) {
  const got = formatNumber(input);
  if (got !== expected) {
    failures++;
    console.log(`  ✗ formatNumber(${input}): expected "${expected}", got "${got}"`);
  }
}

// Parser spot checks
const parserChecks: [string, "ok" | "empty" | "invalid", number | null][] = [
  ["40", "ok", 40],
  ["1,200", "ok", 1200],
  [" 25.5 ", "ok", 25.5],
  ["", "empty", null],
  ["abc", "invalid", null],
  ["Infinity", "invalid", null],
];
for (const [input, expectedStatus, expectedValue] of parserChecks) {
  const got = parseNumber(input);
  if (got.status !== expectedStatus) {
    failures++;
    console.log(`  ✗ parseNumber("${input}"): expected ${expectedStatus}, got ${got.status}`);
    continue;
  }
  if (got.status === "ok" && got.value !== expectedValue) {
    failures++;
    console.log(`  ✗ parseNumber("${input}"): expected value ${expectedValue}, got ${got.value}`);
  }
}

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL TESTS PASSED");
process.exit(failures ? 1 : 0);
