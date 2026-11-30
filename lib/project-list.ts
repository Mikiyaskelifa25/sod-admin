// Project shopping list: combines estimates from different calculators into
// one printable list. Stored in the visitor’s browser (localStorage) — no
// accounts required.

import { fmtUSD } from "./format";

export interface ProjectEntry {
  id: string;
  tool: string;
  headline: string;
  lines: string[];
  addedAt: string;
  checked?: boolean;
  note?: string;
}

const KEY = "lltb-project-list";
export const PROJECT_LIST_EVENT = "lltb-project-list-changed";
const MAX_ENTRIES = 50;

export function getProjectList(): ProjectEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as ProjectEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist(list: ProjectEntry[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(PROJECT_LIST_EVENT));
}

export function addToProjectList(
  entry: Omit<ProjectEntry, "id" | "addedAt">,
): ProjectEntry[] {
  const list = getProjectList().filter(
    (e) => e.tool !== entry.tool || e.headline !== entry.headline,
  );
  const next: ProjectEntry[] = [
    {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      addedAt: new Date().toISOString(),
    },
    ...list,
  ].slice(0, MAX_ENTRIES);
  persist(next);
  return next;
}

export function updateProjectEntry(
  id: string,
  patch: Partial<Pick<ProjectEntry, "tool" | "headline" | "lines" | "checked" | "note">>,
): ProjectEntry[] {
  const next = getProjectList().map((entry) =>
    entry.id === id ? { ...entry, ...patch } : entry,
  );
  persist(next);
  return next;
}

export function toggleProjectEntry(id: string): ProjectEntry[] {
  const next = getProjectList().map((entry) =>
    entry.id === id ? { ...entry, checked: !entry.checked } : entry,
  );
  persist(next);
  return next;
}

export function moveProjectEntry(id: string, direction: -1 | 1): ProjectEntry[] {
  const list = getProjectList();
  const from = list.findIndex((entry) => entry.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  persist(next);
  return next;
}

export function removeFromProjectList(id: string): ProjectEntry[] {
  const next = getProjectList().filter((e) => e.id !== id);
  persist(next);
  return next;
}

export function clearProjectList(): ProjectEntry[] {
  persist([]);
  return [];
}

export function replaceProjectList(entries: ProjectEntry[]): ProjectEntry[] {
  const next = entries.slice(0, MAX_ENTRIES).map((entry, index) => ({
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    tool: String(entry.tool ?? "Custom item").slice(0, 120),
    headline: String(entry.headline ?? "").slice(0, 240),
    lines: Array.isArray(entry.lines)
      ? entry.lines.map((line) => String(line).slice(0, 300)).slice(0, 30)
      : [],
    addedAt: new Date().toISOString(),
    checked: Boolean(entry.checked),
    note: typeof entry.note === "string" ? entry.note.slice(0, 300) : undefined,
  }));
  persist(next);
  return next;
}

export function entryEstimatedCost(entry: ProjectEntry): number {
  const text = `${entry.lines.join(" ")} ${entry.note ?? ""}`;
  const match = text.match(/Estimated cost:\s*\$([\d,]+(?:\.\d{2})?)/i);
  const value = match ? Number(match[1].replace(/,/g, "")) : 0;
  return Number.isFinite(value) ? value : 0;
}

export function projectListText(list: ProjectEntry[]): string {
  const lines: string[] = [
    "MY PROJECT SHOPPING LIST",
    "Lawn & Landscape Toolbox",
    "",
  ];
  list.forEach((entry, i) => {
    lines.push(
      `${i + 1}. [${entry.checked ? "x" : " "}] ${entry.tool} — ${entry.headline}`,
    );
    entry.lines.forEach((line) => lines.push(`    ${line}`));
    if (entry.note) lines.push(`    Note: ${entry.note}`);
    lines.push("");
  });
  const total = list.reduce((sum, entry) => sum + entryEstimatedCost(entry), 0);
  lines.push(`Estimated total: ${fmtUSD(total)}`);
  lines.push("Confirm quantities and prices with suppliers before buying.");
  return lines.join("\n");
}
