/* REACH Scholarships: shared helpers. The directory lives in MyEFF's database
   (eff_scholarships, refreshed every morning from 64 sources by MyEFF's
   /api/cron/scholarships); REACH only reads it with the public key through the
   anon functions eff_scholarships_search / eff_scholarship / eff_scholarships_by_slugs /
   eff_scholarships_stats / eff_scholarships_candidates. National runs it from
   MyEFF → National → Scholarships. Nothing about a student is stored anywhere:
   saved lists and quiz answers stay in the student's own browser. */

export const SUPABASE = "https://voljlrqyruluuqrfqwww.supabase.co";
export const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZvbGpscnF5cnVsdXVxcmZxd3d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUyNTY2NTEsImV4cCI6MjEwMDgzMjY1MX0.O9Ini6y-jLZIyVClID9mslNwi4Ga33EieKGEhX0QSao";

export async function rpc<T>(fn: string, body: Record<string, unknown> = {}, revalidate = 300): Promise<T> {
  const r = await fetch(`${SUPABASE}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...(typeof window === "undefined" ? { next: { revalidate } } : {}),
  } as RequestInit);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { message?: string })?.message || "Something went wrong. Try again in a second.");
  return d as T;
}

/* A deep record: the structured, checked layer (MyEFF eff_sch_deep, seeded 3 Nov 2026 from providers' own sites).
   Where one exists its facts win; the listing keeps everything else. A field is null when the official page
   doesn't state it, and the page shows an honest blank. */
export type Deep = {
  id: number; status: "verified" | "needs_review" | "unverified"; verified: boolean; open: boolean; rollover: boolean;
  provider: string | null; provider_type: string | null; amount_text: string | null; amount_min: number | null; amount_max: number | null; renewable: boolean | null;
  deadline_text: string | null; deadline_date: string | null; deadline_type: "fixed" | "rolling" | "varies_by_school" | null;
  eligibility_text: string | null; gpa_min: number | null; level: string | null; enrollment: string | null; citizenship: string | null;
  state_residency: string | null; states: string[]; major_field: string | null; demographic_focus: string | null; need_based: boolean;
  essay_required: boolean | null; num_awards: number | null; application_url: string | null; source_url: string | null; last_verified_at: string | null;
  /* where the record came from: "seed" and "national" were checked by a person; "crawl" was found by REACH's reader */
  origin?: "seed" | "national" | "crawl" | string | null;
};
export type Card = {
  slug: string; title: string; sponsor: string | null; amount: string | null; amount_numeric: number | null;
  deadline_kind: "date" | "rolling" | "varies"; deadline: string | null; levels: string[]; featured?: boolean; current?: boolean; deep?: Deep;
};
export const checkedOn = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }) : null);
export type Detail = Card & {
  summary: string | null; url: string; eligibility: Record<string, unknown>; current: boolean; checked: string | null; seen: string | null;
  source: { name: string; url: string; permission: string; note: string | null };
};
export type College = { unitid: number; name: string; state?: string | null };
/* `named` (eff_scholarships_find3): when a field, a state or a level is chosen, how many of the results are made for
   that pick. They come first in `items`; null when none of the three is chosen. */
export type Search = { total: number; page: number; pages: number; items: Card[]; verified_open?: number; scope?: "open" | "college" | "all"; college?: College | null; leads?: number; named?: number | null };
export type Stats = { current: number; closing_soon: number; sources: number; updated: string | null };
/* eff_scholarships_stats2: "open" = open to students anywhere and carrying real facts; "campus" = only for
   students at one college, across "colleges" colleges. */
export type Stats2 = { open: number; open_soon: number; campus: number; colleges: number; current: number; updated: string | null };

/* Three honest labels, never mixed up:
   - "Checked by EFF": a person read the provider's own page and wrote down the facts.
   - "Read from their page": REACH's reader (rules, no AI) found the scholarship's own page and read an amount,
     a deadline or a minimum GPA off it. Usually right, so the student is told to confirm it there.
   - "Found on their site": a link REACH found with nothing read yet. Shown as found, never as checked. */
const hasFacts = (d?: Deep | null) => Boolean(d && (d.amount_text || d.amount_min != null || d.amount_max != null || d.deadline_type || d.eligibility_text));
export const isChecked = (c: Pick<Card, "deep">) => Boolean(c.deep?.verified && hasFacts(c.deep) && c.deep.origin !== "crawl");
export const isRead = (c: Pick<Card, "deep">) => Boolean(c.deep?.verified && hasFacts(c.deep) && c.deep.origin === "crawl");
export const isLead = (c: Pick<Card, "deep">) => Boolean(c.deep && !isChecked(c) && !isRead(c));

/* An amount worth showing: a number, or words that say what the award pays for ("Full tuition", "Tuition and
   fees", "Last-dollar: covers what's left after other aid"). "Varies", "TBD", "Not stated" and "See the portal"
   are not amounts. Before this, only an amount with a number in it counted, so a full-tuition scholarship said
   "Amount not stated" on its card, right above "What you get: Full tuition". */
const NO_AMOUNT = /^(\$+\s*)?(var|vair|tbd|to be (determined|announced)|not (stated|specified|listed|published|available)|n\/?a$|none|unknown|undetermined|(award )?amounts? (is |are )?(not|var|to be)|awards? var|see |contact )|^\$*$/i;
export const hasAmount = (a?: string | null) => { const t = (a || "").trim(); return Boolean(t) && (/\d/.test(t) || !NO_AMOUNT.test(t)); };
/* The page says the amount varies (not the same as saying nothing). */
export const amountVaries = (a?: string | null) => /^(\$+\s*)?(var|vair)|^(award )?amounts? var|^awards? var/i.test((a || "").trim());
/* Shown in the big type: any number, or a short phrase. A sentence is shown in the plain size. */
export const amountIsShort = (a?: string | null) => { const t = (a || "").trim(); return /\d/.test(t) || t.length <= 24; };
/* On a card a long sentence is cut at about two lines; the scholarship's own page shows all of it. */
export const amountLine = (a?: string | null) => { const t = (a || "").trim(); return t.length > 96 ? t.slice(0, 94).replace(/[\s,;:(]+\S*$/, "") + "…" : t; };

/* A long amount line ("$5,000 per year, renewable for up to three additional years (up to $20,000 total)") used to be
   drawn whole in the biggest type, nine lines tall on a phone. amountParts splits it into the money at its start and
   the rest of the provider's own sentence, in the same words and the same order: nothing is added, worked out or
   reworded, and a number from the middle of a sentence (an income limit, a total fund) is never lifted into the
   headline. When the line doesn't start with the money, its first clause is the headline if it is short and names a
   dollar amount; otherwise there is no headline and the whole line is shown in the reading size. */
export type AmountParts = { head: string; rest: string; size: "big" | "mid" | "plain" };
const MONEY = String.raw`\$\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:million|billion))?`;
const LEAD = new RegExp(String.raw`^(?:(?:up to|from|nearly|over|about|at least|approximately|around)\s)?(?:${MONEY}(?:\s[^\s$(),;:]+){1,3}\s(?:up\s)?to\s${MONEY}|${MONEY}(?:\s?(?:to|or|and|-|–)\s?${MONEY})*|\d{1,3}%(?:\sof\s(?:tuition|need))?)`, "i");
const UNIT = /^(?:\s(?:per|a|each|every)\s(?:academic\s|school\s)?(?:year|semester|term|quarter|month|week)|\s(?:annually|yearly)|\/(?:year|yr|semester|term|month|week))(?![a-z])/i;
const tidyRest = (r: string) => { let x = r.replace(/^[\s,;:.–-]+/, "").trim(); if (/^\([^()]*\)$/.test(x)) x = x.slice(1, -1).trim(); return x; };
/* Where the first clause ends: " (", "; ", ": ", or a full stop that really ends a sentence (not "U.S. college"). */
const clauseEnd = (t: string) => {
  const at = [t.indexOf(" ("), t.indexOf("; "), t.indexOf(": ")].filter((i) => i > 0);
  const dot = /[a-z0-9)]{2}\. (?=[A-Z])/.exec(t); if (dot) at.push(dot.index + 2);
  return at.length ? Math.min(...at) : -1;
};
export const amountParts = (a?: string | null): AmountParts => {
  const t = (a || "").replace(/\s+/g, " ").trim();
  if (!t) return { head: "", rest: "", size: "plain" };
  if (t.length <= 24) return { head: t, rest: "", size: "big" };
  const m = LEAD.exec(t);
  if (m) {
    let head = m[0]; let rest = t.slice(head.length);
    const u = UNIT.exec(rest); if (u && (head + u[0]).length <= 24) { head += u[0]; rest = rest.slice(u[0].length); }
    if ((!rest || /^[\s,;:.()]/.test(rest)) && head.length <= 56) return { head, rest: tidyRest(rest), size: head.length <= 24 ? "big" : "mid" };
  }
  const cut = clauseEnd(t); const first = cut > 0 ? t.slice(0, cut) : t;
  if (first.length <= 56 && /\$\s?\d/.test(first)) return { head: first, rest: cut > 0 ? tidyRest(t.slice(cut)) : "", size: first.length <= 24 ? "big" : "mid" };
  if (t.length <= 56 && !/\d/.test(t)) return { head: t, rest: "", size: "mid" };
  return { head: "", rest: t, size: "plain" };
};
/* The rest of an amount line on a card, cut at about two lines. */
export const amountRest = (r: string, max = 88) => (r.length > max ? r.slice(0, max - 2).replace(/[\s,;:(]+\S*$/, "") + "…" : r);

// ---------- My college (this browser only) ----------
export const COLLEGE_KEY = "reach-my-college";
export function readCollege(): College | null {
  try {
    const v = JSON.parse(localStorage.getItem(COLLEGE_KEY) || "null");
    if (v && typeof v.unitid === "number" && typeof v.name === "string") return { unitid: v.unitid, name: v.name, state: typeof v.state === "string" ? v.state : null };
    const xp = JSON.parse(localStorage.getItem("reach-xp") || "null");
    if (xp?.college && typeof xp.college.unitid === "number" && typeof xp.college.name === "string") return { unitid: xp.college.unitid, name: xp.college.name, state: null };
  } catch { /* private mode */ }
  return null;
}
export function writeCollege(c: College | null) {
  try { if (c) localStorage.setItem(COLLEGE_KEY, JSON.stringify(c)); else localStorage.removeItem(COLLEGE_KEY); } catch { /* private mode */ }
}

export const LEVELS = [
  { v: "high school", label: "High school" },
  { v: "undergraduate", label: "College (undergrad)" },
  { v: "graduate", label: "Grad school" },
  { v: "trade school", label: "Trade school" },
];

/* Whole calendar days until the deadline date: 0 today, 1 tomorrow. (It used to round up from the hours left, so
   a deadline tomorrow read "2 days left".) */
export function daysLeft(deadline: string | null) {
  if (!deadline) return null;
  const [y, m, d] = deadline.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
}
export function dueLabel(c: Pick<Card, "deadline" | "deadline_kind">) {
  if (c.deadline) {
    const d = daysLeft(c.deadline);
    const date = new Date(`${c.deadline}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: new Date(`${c.deadline}T12:00:00`).getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
    if (d !== null && d <= 0) return "Due today";
    if (d !== null && d === 1) return "Due tomorrow";
    if (d !== null && d <= 14) return `${d} days left · ${date}`;
    return `Due ${date}`;
  }
  return c.deadline_kind === "rolling" ? "Rolling: apply anytime" : "Deadline varies";
}
export const urgent = (c: Pick<Card, "deadline">) => { const d = daysLeft(c.deadline); return d !== null && d <= 14; };

// ---------- Saved list (this browser only) ----------
export const SAVED_KEY = "reach-saved-scholarships";
export function readSaved(): string[] {
  try { const v = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []; } catch { return []; }
}
export function writeSaved(list: string[]) {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, 200))); window.dispatchEvent(new Event("reach-saved")); } catch { /* private mode: nothing saved */ }
}

// ---------- Calendar (.ics), made in the browser ----------
export function icsFor(items: Array<Pick<Card, "slug" | "title" | "sponsor" | "deadline">>) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const events = items.filter((i) => i.deadline).flatMap((i) => {
    const day = i.deadline!.replace(/-/g, "");
    const url = `https://reach.estherfundsfoundation.org/scholarships/${i.slug}`;
    return [
      "BEGIN:VEVENT", `UID:${i.slug}@reach.estherfundsfoundation.org`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${esc(`Due: ${i.title}`)}`,
      `DESCRIPTION:${esc(`${i.sponsor ? `Offered by ${i.sponsor}. ` : ""}Check the provider's page for the exact time it closes. ${url}`)}`,
      `URL:${url}`,
      "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", `DESCRIPTION:${esc(`One week left: ${i.title}`)}`, "END:VALARM",
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(`Due tomorrow: ${i.title}`)}`, "END:VALARM",
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Esther Funds Foundation//REACH Scholarships//EN", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
}
export function downloadIcs(items: Array<Pick<Card, "slug" | "title" | "sponsor" | "deadline">>, name = "reach-scholarship-deadlines.ics") {
  const blob = new Blob([icsFor(items)], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
