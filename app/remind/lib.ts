/* Remind me: the shared pieces. A reminder is one thing with one due time and up to four times REACH nudges her
   before it. Signed in, they live in her My REACH account (MyEFF: eff_reach_reminders, private to her; nobody at EFF
   has a screen that reads what she wrote). Signed out, they stay in this browser ("reach-remind") and move to her
   account the first time she signs in. */
import type { Kind } from "./parse";

export type Item = {
  id: string; title: string; note: string | null; kind: Kind; due_at: string; all_day: boolean;
  nudge_keys: string[]; email_on: boolean; group_id: string | null; step_no: number | null; est_minutes: number | null;
  done_at: string | null; created_at?: string; remind_at: string[];
};
export type Prefs = { email_on: boolean; tz: string; feed: string };
export type Me = { email: string; email_live: boolean; prefs: Prefs; items: Item[] };

export const KINDS: { k: Kind; label: string }[] = [
  { k: "homework", label: "Homework" }, { k: "exam", label: "Test or exam" }, { k: "class", label: "Class" }, { k: "form", label: "Form or deadline" },
  { k: "bill", label: "Bill or payment" }, { k: "appointment", label: "Appointment" }, { k: "step", label: "A step" }, { k: "other", label: "Something else" },
];
export const kindLabel = (k: string) => KINDS.find((x) => x.k === k)?.label || "Something else";

/* When REACH nudges her. Worked out here, in her own time zone, and saved as exact moments. */
const atTime = (d: Date, addDays: number, h: number, m = 0) => { const x = new Date(d); x.setDate(x.getDate() + addDays); x.setHours(h, m, 0, 0); return x; };
export const NUDGES: { k: string; label: string; timedOnly?: boolean; at: (due: Date, now: Date) => Date }[] = [
  { k: "w1", label: "A week before", at: (due) => atTime(due, -7, 9) },
  { k: "d2", label: "2 days before", at: (due) => atTime(due, -2, 9) },
  { k: "eve", label: "The evening before", at: (due) => atTime(due, -1, 18) },
  { k: "am", label: "That morning", at: (due) => atTime(due, 0, 8) },
  { k: "h1", label: "1 hour before", timedOnly: true, at: (due) => new Date(due.getTime() - 3600000) },
  { k: "at", label: "Right when it's due", timedOnly: true, at: (due) => new Date(due) },
  { k: "soon", label: "In 1 hour from now", at: (_due, now) => new Date(now.getTime() + 3600000) },
];

/* The nudges that can still happen: after now, and not after it's due. */
export function possible(due: Date, allDay: boolean, now = new Date()) {
  return NUDGES.filter((n) => {
    if (n.timedOnly && allDay) return false;
    const t = n.at(due, now).getTime();
    return t > now.getTime() + 60000 && t <= due.getTime();
  });
}
export function timesFor(due: Date, allDay: boolean, keys: string[], now = new Date()) {
  const ok = possible(due, allDay, now);
  const seen = new Set<number>(); const out: string[] = [];
  for (const k of keys) {
    const n = ok.find((x) => x.k === k); if (!n) continue;
    const t = new Date(n.at(due, now)); t.setSeconds(0, 0);
    if (!seen.has(t.getTime())) { seen.add(t.getTime()); out.push(t.toISOString()); }
  }
  return out.sort().slice(0, 4);
}
export function defaultNudges(kind: Kind, due: Date, allDay: boolean, now = new Date()) {
  const ok = possible(due, allDay, now).map((n) => n.k);
  const days = (due.getTime() - now.getTime()) / 86400000;
  let want: string[];
  if (kind === "step") want = allDay ? ["am"] : ["at"];
  else if (kind === "appointment" || kind === "class") want = days >= 1 ? ["eve", "am", "h1"] : ["am", "h1"];
  else if (days >= 7) want = ["w1", "eve", "am"];
  else if (days >= 3) want = ["d2", "eve", "am"];
  else want = allDay ? ["eve", "am"] : ["eve", "am", "h1"];
  let got = want.filter((k) => ok.includes(k));
  if (!got.length) got = ok.includes("h1") ? ["h1"] : ok.includes("at") ? ["at"] : ok.includes("soon") ? ["soon"] : [];
  return got;
}

/* dates, said the way a person says them */
const two = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const hm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
export function fromParts(day: string, time: string, allDay: boolean) {
  const [y, m, d] = day.split("-").map(Number); if (!y || !m || !d) return null;
  const [h, mi] = allDay || !time ? [23, 59] : time.split(":").map(Number);
  const x = new Date(y, m - 1, d, h || 0, mi || 0, 0, 0);
  return Number.isNaN(x.getTime()) ? null : x;
}
export function dayDiff(d: Date, now = new Date()) {
  const a = new Date(d); a.setHours(0, 0, 0, 0); const b = new Date(now); b.setHours(0, 0, 0, 0);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}
export function sayDay(d: Date, now = new Date()) {
  const n = dayDiff(d, now);
  if (n === 0) return "Today"; if (n === 1) return "Tomorrow"; if (n === -1) return "Yesterday";
  const opt: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" };
  if (d.getFullYear() !== now.getFullYear()) opt.year = "numeric";
  return d.toLocaleDateString("en-US", opt);
}
export const sayTime = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export function sayWhen(iso: string, allDay: boolean, now = new Date()) {
  const d = new Date(iso);
  return allDay ? `${sayDay(d, now)}, any time` : `${sayDay(d, now)} at ${sayTime(d)}`;
}
export function sayIn(iso: string, now = new Date()) {
  const n = dayDiff(new Date(iso), now);
  if (n === 0) return ""; if (n === 1) return ""; if (n > 1) return `in ${n} days`;
  return n === -1 ? "" : `${-n} days ago`;
}
export const sayNudge = (iso: string, now = new Date()) => { const d = new Date(iso); return `${sayDay(d, now)} ${sayTime(d)}`; };

export type Bucket = "late" | "today" | "week" | "later" | "done";
export function bucket(it: Item, now = new Date()): Bucket {
  if (it.done_at) return "done";
  const d = new Date(it.due_at);
  if (d.getTime() < now.getTime()) return "late";
  const n = dayDiff(d, now);
  return n === 0 ? "today" : n <= 7 ? "week" : "later";
}
export const BUCKETS: { k: Bucket; label: string; hint?: string }[] = [
  { k: "late", label: "Slipped past", hint: "It happens. Move it, or check it off." },
  { k: "today", label: "Today" }, { k: "week", label: "This week" }, { k: "later", label: "Later" }, { k: "done", label: "Done" },
];

/* this browser's own list, for a student who hasn't signed in */
const STORE = "reach-remind";
export function readLocal(): Item[] {
  try { const v = JSON.parse(localStorage.getItem(STORE) || "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.title === "string" && typeof x.due_at === "string") : []; } catch { return []; }
}
export function writeLocal(items: Item[]) { try { localStorage.setItem(STORE, JSON.stringify(items.slice(0, 300))); } catch { /* private window */ } }
export const localId = () => `l-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
export const isLocal = (id: string) => id.startsWith("l-");

/* one event, straight into Google Calendar (no sign-in with REACH needed) */
const utc = (d: Date) => `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}00Z`;
export function span(it: Pick<Item, "due_at" | "kind" | "est_minutes">) {
  const due = new Date(it.due_at); const mins = Math.max(5, Math.min(600, it.est_minutes || (it.kind === "appointment" || it.kind === "class" || it.kind === "exam" ? 60 : 30)));
  /* a class, a test or an appointment starts at its time; a deadline ends at its time */
  return it.kind === "appointment" || it.kind === "class" || it.kind === "exam" ? { start: due, end: new Date(due.getTime() + mins * 60000) } : { start: new Date(due.getTime() - mins * 60000), end: due };
}
export function gcalUrl(it: Item) {
  const due = new Date(it.due_at); let dates: string;
  if (it.all_day) { const a = ymd(due).replace(/-/g, ""); const n = new Date(due); n.setDate(n.getDate() + 1); dates = `${a}/${ymd(n).replace(/-/g, "")}`; }
  else { const s = span(it); dates = `${utc(s.start)}/${utc(s.end)}`; }
  const q = new URLSearchParams({ action: "TEMPLATE", text: it.title, dates, details: `${it.note ? `${it.note}\n\n` : ""}From REACH Remind me: https://reach.estherfundsfoundation.org/remind` });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
