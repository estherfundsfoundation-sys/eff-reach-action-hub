/* REACH Scholarships: the directory's filters, kept in one place. A filter lives in the page's address, so any view
   can be shared, bookmarked and walked back with the Back button. The finder (Finder.tsx), the results
   (Directory.tsx) and the browse lists (browse.ts) all read these. */
import { LEVELS } from "./lib";
import { FIELDS, FOR, STATE_NAMES, type Browse } from "./browse";

export type Params = {
  q?: string; level?: string; deadline?: string; sort?: string; page?: string; state?: string; gpa?: string;
  major?: string; focus?: string; amount?: string; checked?: string; scope?: string; college?: string;
};
export type Scope = "open" | "college" | "all";

export const FOCUS: Array<[string, string]> = FOR.map(([, v, label]) => [v, label]);
export const FIELD_OPTS: Array<[string, string]> = FIELDS.map(([, label, term]) => [term, label]);
export const AMOUNTS: Array<[string, string]> = [["500", "$500"], ["1000", "$1,000"], ["2500", "$2,500"], ["5000", "$5,000"], ["10000", "$10,000"]];
export const GPAS = ["2.0", "2.25", "2.5", "2.75", "3.0", "3.25", "3.5", "3.75", "4.0"];
export const STATES = Object.keys(STATE_NAMES);
/* Short names for the level picker (the long ones are in LEVELS). */
export const LEVEL_SHORT: Record<string, string> = { "high school": "High school", undergraduate: "College", graduate: "Grad school", "trade school": "Trade school" };

const KEYS = ["q", "level", "deadline", "sort", "state", "gpa", "major", "focus", "amount", "checked", "scope", "college"] as const;
const DEFAULTS: Partial<Record<(typeof KEYS)[number], string>> = { level: "all", deadline: "upcoming", sort: "deadline", scope: "open" };

/* What the address says, tidied: one value per key, trimmed, nothing oversized. */
export function readParams(sp: Record<string, string | string[] | undefined>): Params {
  const out: Params = {};
  for (const k of [...KEYS, "page"] as const) {
    const raw = sp[k];
    const v = (Array.isArray(raw) ? raw[0] : raw) ?? "";
    const t = String(v).trim().slice(0, 120);
    if (t) out[k] = t;
  }
  return out;
}

/* The address of a directory view. Defaults are left out, so the plain directory is just /scholarships. */
export function dirHref(p: Params, over: Partial<Params> = {}, hash = "") {
  const n: Params = { ...p, ...over };
  const q = new URLSearchParams();
  for (const k of KEYS) {
    const v = (n[k] ?? "").trim();
    if (!v || DEFAULTS[k] === v) continue;
    if (k === "college" && n.scope !== "college") continue;
    q.set(k, v);
  }
  if (n.page && n.page !== "1") q.set("page", n.page);
  const s = q.toString();
  return `/scholarships${s ? `?${s}` : ""}${hash ? `#${hash}` : ""}`;
}

/* A browse list's filter, as directory filters (browse.ts keeps them in the database's own names). */
export function presetParams(find: Browse["find"]): Params {
  const f = find as Record<string, unknown>;
  const s = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  return { level: s(f.level), deadline: s(f.deadline), focus: s(f.focus), major: s(f.major), state: s(f.state), amount: s(f.amount_min), sort: s(f.sort), checked: f.verified ? "1" : undefined };
}

export const levelLabel = (v?: string) => LEVELS.find((l) => l.v === v)?.label ?? v ?? "";
export const fieldLabel = (v?: string) => FIELD_OPTS.find(([t]) => t === (v || "").toLowerCase())?.[1] ?? v ?? "";
export const focusLabel = (v?: string) => FOCUS.find(([k]) => k === v)?.[1] ?? v ?? "";
export const stateName = (v?: string) => STATE_NAMES[(v || "").toUpperCase()] ?? v ?? "";

/* Every filter that is on, as a chip she can take off with one tap. */
export type Chip = { key: keyof Params; label: string };
export function chipsFor(p: Params): Chip[] {
  const out: Chip[] = [];
  if (p.q) out.push({ key: "q", label: `“${p.q}”` });
  if (p.level && p.level !== "all") out.push({ key: "level", label: LEVEL_SHORT[p.level] ?? levelLabel(p.level) });
  if (p.deadline === "soon") out.push({ key: "deadline", label: "Closing in 30 days" });
  if (p.deadline === "rolling") out.push({ key: "deadline", label: "Apply anytime" });
  if (p.state) out.push({ key: "state", label: stateName(p.state) });
  if (p.focus) out.push({ key: "focus", label: focusLabel(p.focus) });
  if (p.major) out.push({ key: "major", label: fieldLabel(p.major) });
  if (p.amount && /^\d+$/.test(p.amount)) out.push({ key: "amount", label: `$${Number(p.amount).toLocaleString("en-US")} or more` });
  if (p.gpa) out.push({ key: "gpa", label: `GPA ${p.gpa}` });
  if (p.checked === "1") out.push({ key: "checked", label: "Checked by EFF" });
  if (p.sort === "amount") out.push({ key: "sort", label: "Biggest first" });
  return out;
}
/* How many of the "more filters" are on (the ones folded away on a phone). */
export const moreCount = (p: Params) => [p.focus, p.major, p.amount, p.gpa, p.checked === "1" ? "1" : "", p.sort && p.sort !== "deadline" ? "1" : ""].filter(Boolean).length;

const LEVEL_WHO: Record<string, string> = { "high school": "high school students", undergraduate: "college students", graduate: "graduate students", "trade school": "trade school students" };

/* When a field, a state or a level is chosen, the scholarships made for that pick come first (`named` of them).
   This is the line that says so, in plain words. Null when none of the three is chosen or none is made for it. */
export function namedLine(p: Params, named: number | null | undefined): string | null {
  if (named == null || named < 1) return null;
  const picks = [p.major ? "major" : "", p.state ? "state" : "", p.level && p.level !== "all" ? "level" : ""].filter(Boolean);
  if (!picks.length) return null;
  const n = named.toLocaleString("en-US");
  const one = named === 1;
  if (picks.length > 1) return `${n} ${one ? "is" : "are"} made for your picks, shown first.`;
  if (p.major) return `${n} ${one ? "has" : "have"} “${p.major}” in the name, shown first.`;
  if (p.state) return `${n} ${one ? "is" : "are"} for ${stateName(p.state)} residents, shown first.`;
  return `${n} ${one ? "is" : "are"} made for ${LEVEL_WHO[p.level ?? ""] ?? "your level"}, shown first.`;
}
