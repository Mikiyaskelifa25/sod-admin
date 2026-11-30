// Shared type contracts for the calculator platform.
// Engines (lib/calculators/*.ts) own their field configs and compute logic;
// the generic widget (components/calculators/calculator-widget.tsx) renders
// any engine, and the page template (server) renders content around it.

import type { FieldMessages } from "./validation";

export type UnitSystem = "us" | "metric";

export interface SelectOption {
  value: string;
  label: string;
}

/** Snapshot passed to field visibility predicates and cross-field validation. */
export interface FormSnapshot {
  numbers: Record<string, number>;
  options: Record<string, string>;
  unit: UnitSystem;
}

interface FieldBase {
  key: string;
  label: string;
  /** Explains the input on the page AND under the field in the form. */
  hint: string;
  hideWhen?: (snapshot: FormSnapshot) => boolean;
}

export interface NumberFieldConfig extends FieldBase {
  kind: "number";
  /** Default value per unit system (a plain number applies to both). */
  defaults: number | { us: number; metric: number };
  /** Unit word shown after the label, e.g. "(feet)" or "($ per cubic yard)". */
  unitLabel?: string | { us: string; metric: string };
  /** Small text inside the input on the right, e.g. "ft" or "%". */
  suffix?: string | { us: string; metric: string };
  /** Quick preset buttons under the input (values in the active unit). */
  chips?: { us: number[]; metric: number[] };
  /** true (default) → must be > 0; false → 0 is allowed, negatives are not. */
  positive?: boolean;
  /** Upper bound per unit system. */
  max?: { us: number; metric: number };
  messages?: Partial<FieldMessages>;
}

export interface SelectFieldConfig extends FieldBase {
  kind: "select";
  options: SelectOption[];
  defaults: string;
}

export type CalcField = NumberFieldConfig | SelectFieldConfig;

export interface StatSpec {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  accent?: boolean;
}

export interface BreakdownRow {
  item: string;
  detail?: string;
  quantity: string;
}

export interface BreakdownGroup {
  title: string;
  rows: BreakdownRow[];
  note?: string;
}

export interface CostLine {
  label: string;
  note?: string;
  amount: number;
}

export interface CalcOutput {
  /** The single most important answer, shown in the hero card. */
  headline: { value: string; unit: string; caption: string };
  stats: StatSpec[];
  /** Material shopping list groups (bags, bulk, lumber…). */
  breakdown?: BreakdownGroup[];
  /** Cost estimate lines + total. */
  costs?: { lines: CostLine[]; total: number; note?: string };
  /** Caveats shown under the results. */
  notes?: string[];
  /** Machine-friendly summary for the project list / copy / print features. */
  summary: { tool: string; headline: string; lines: string[] };
}

export interface CalcEngine {
  id: string;
  /** Compute with values as entered in the ACTIVE unit system. */
  compute(
    values: Record<string, number>,
    options: Record<string, string>,
    unit: UnitSystem,
  ): CalcOutput;
  fields: CalcField[];
  /** Cross-field checks (e.g. soil mix percentages must sum to 100). */
  crossValidate?: (
    numbers: Record<string, number>,
    options: Record<string, string>,
  ) => { key: string; message: string }[];
}
