// Input parsing + validation shared by the generic calculator engine.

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

export interface FieldMessages {
  empty: string;
  invalid: string;
  min: string;
  max: string;
}

/** Builds sensible default messages from the field label and unit word. */
export function makeMessages(opts: {
  label: string;
  example: string;
  unitWord?: string;
  positive: boolean;
  max?: number;
  overrides?: Partial<FieldMessages>;
}): FieldMessages {
  const { label, example, unitWord, positive, max, overrides } = opts;
  const unitTail = unitWord ? ` ${unitWord}` : "";
  const base: FieldMessages = {
    empty: `Enter ${label}, for example ${example}.`,
    invalid: `Enter a valid number for ${label} — digits with an optional decimal point.`,
    min: positive
      ? `${label} must be greater than 0${unitTail}.`
      : `${label} can’t be negative. Enter 0 or more.`,
    max: max !== undefined
      ? `${label} looks too large. Enter ${max.toLocaleString("en-US")}${unitTail} or less.`
      : `${label} looks too large.`,
  };
  return { ...base, ...overrides };
}
