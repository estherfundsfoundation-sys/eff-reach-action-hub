/* Balance Review: the rules (14 Dec 2026, Shayna: "an interactive Auto Balance Review & Hidden Money Diagnostic Tool
   for college students across all 50 states ... zero external APIs"; "we need to upgrade that can help with balances
   that can help give them a plan").

   Three sources, all local or EFF's own:
   - states.json: every state + DC (grant, money programs, waivers, undocumented rules, transcript law, compacts),
     built from EFF's 50-state research of 14 Dec 2026 (MyEFF research_notes/Fifty state balance aid rules). Each
     fact carries conf "confirmed" (read on an official page) or "reported" (seen in search results of official
     pages); the page says which. Update it by regenerating the file, never by typing a fact from memory.
   - ../owed/rules: the federal moves (Parent PLUS denial, special circumstances, override, SAP, pending aid ...).
   - The college itself from MyEFF (eff_campus_search / eff_campus_public): its aid link and verified office emails.

   EFF teaches and navigates; the school decides. Everything removable is "up to" and "ask for", never promised. */

import RULES from "./states.json";
import { buildMoves, usd, num, type Ans, type Move } from "../owed/rules";

export type Conf = "confirmed" | "reported";
type Link = { name: string; url: string } | null;
export type StateRule = {
  name: string;
  agency: Link;
  alt_app: Link;
  grant: { name: string; url?: string | null; max?: string | null; timing?: "open" | "ask" | "closed" | null; deadline?: string | null; next?: string | null; note?: string | null; conf?: Conf } | null;
  money: { name: string; kind: string; who?: string | null; amount?: string | null; how?: string | null; url?: string | null; conf?: Conf }[];
  waivers: { group: string; name: string; covers?: string | null; limits?: string | null; statute?: string | null; url?: string | null; status?: string | null; conf?: Conf }[];
  undocumented: { tuition?: string | null; aid?: string | null; app?: string | null; note?: string | null; conf?: Conf } | null;
  transcript: { level?: string | null; statute?: string | null; summary?: string | null; private?: boolean | null; conf?: Conf } | null;
  collections: { summary: string; conf?: Conf } | null;
  compacts: string[];
  sources: string[];
};
type Compact = { name: string; states: string[]; what: string; how: string; url: string };
type Rules = { checked: string; states: Record<string, StateRule>; compacts: Record<string, Compact>; federal: { key: string; text: string; source?: string }[]; billstrip: { key: string; title: string; rule: string; show?: string; ask?: string; deadline?: string; who?: string }[] };
export const R = RULES as unknown as Rules;
export const stateRule = (st?: string | null): StateRule | null => (st && R.states[st.toUpperCase()]) || null;

/* What's on the bill. Amounts are optional; they feed the "up to" numbers. */
export const BILL: { key: string; label: string; help?: string }[] = [
  { key: "tuition", label: "Tuition" },
  { key: "fees", label: "Required fees (general, technology, activity)" },
  { key: "nonres", label: "Out-of-state or nonresident charge", help: "Sometimes shown inside tuition as a higher rate." },
  { key: "housing", label: "Housing or dorm" },
  { key: "meals", label: "Meal plan" },
  { key: "health", label: "Student health insurance", help: "Often $1,000 to $3,000 a year, added automatically." },
  { key: "late", label: "Late fees or late registration fee" },
  { key: "course", label: "Course, lab or program fees" },
  { key: "parking", label: "Parking, library or other fines" },
  { key: "old", label: "A balance from an earlier term" },
];

/* Her situation beyond the federal questions in ../owed/rules. */
export type Life = {
  coverage?: "yes" | "medicaid" | "no" | "unsure";      // other health insurance?
  instate?: "12plus" | "less" | "outofstate";             // lived in this school's state how long?
  home?: string;                                          // home state if out-of-state
  dropped?: "yes" | "no";                                 // stopped going to classes for a medical or family emergency
  groups?: string[];                                      // foster, homeless, guard, veteran_dep, first_responder, native
  status?: "citizen" | "eligible" | "daca" | "undoc" | "tps" | "skip";
};

export type Item = { key: string; amount: number };
export type Strip = { key: string; title: string; upTo: number; office: string; why: string; ask: string; proof?: string; conf?: Conf; link?: { href: string; label: string } };
export type Money = { key: string; title: string; amount?: string | null; why: string; how: string; url?: string | null; conf?: Conf; timing?: string | null };

const amt = (items: Item[], k: string) => items.find((i) => i.key === k)?.amount || 0;
const has = (items: Item[], k: string) => items.some((i) => i.key === k);

/* 1. What she can ask to have taken off or reduced. */
export function stripMoves(items: Item[], life: Life, st: StateRule | null, schoolState?: string | null): Strip[] {
  const out: Strip[] = [];
  if (has(items, "health") && (life.coverage === "yes" || life.coverage === "medicaid")) out.push({
    key: "health", title: "Waive the student health insurance charge", upTo: amt(items, "health"), office: "Student health or student accounts",
    why: "Most colleges add their own health plan automatically, and remove it when you show other coverage. Deadlines are usually early in the term, but many schools still grant a late waiver if you ask and show you were covered the whole time.",
    proof: life.coverage === "medicaid" ? "Your Medicaid card. Ask whether your state's Medicaid works near campus, because some schools won't accept out-of-state Medicaid." : "Your insurance card, and proof it covers you for the whole term.",
    ask: "I have other health coverage for the whole term. I'd like to waive the student health insurance charge. If the waiver deadline has passed, can I request a late waiver or an appeal?",
  });
  if (has(items, "nonres") && life.instate === "12plus") out.push({
    key: "residency", title: "Ask to be reclassified as an in-state student", upTo: amt(items, "nonres"), office: "Registrar or residency office",
    why: "You've lived in this state for at least a year. Most states let a student change to in-state tuition after 12 months of living there for reasons other than school, with proof. The rules are set by your state, so the office decides.",
    proof: "A lease, utility bills, a state ID or driver's license, a voter registration, and state tax returns, dated 12 months back.",
    ask: "I have lived in this state for more than 12 months. I'd like to apply to be reclassified as a resident for tuition. What form and documents do you need, and what is the deadline for this term?",
  });
  if (has(items, "nonres") && life.instate === "outofstate" && life.home && schoolState) {
    const home = life.home.toUpperCase(), sch = schoolState.toUpperCase();
    for (const [k, c] of Object.entries(R.compacts || {})) {
      if (c.states?.includes(home) && c.states?.includes(sch)) out.push({
        key: `compact-${k}`, title: `Ask about the ${c.name} tuition discount`, upTo: 0, office: "Admissions or student accounts",
        why: `${c.what} Both your home state and your school's state belong to it. ${c.how}`,
        ask: `I'm from ${stateRule(home)?.name || home}. Does my program take part in the ${c.name}, and can I be considered for the reduced rate for my remaining terms?`,
        link: c.url ? { href: c.url, label: `About the ${c.name}` } : undefined,
      });
    }
  }
  if (life.dropped === "yes") out.push({
    key: "withdraw", title: "Ask for a medical or hardship withdrawal", upTo: amt(items, "tuition") + amt(items, "fees"), office: "Dean of Students and the registrar",
    why: "If a medical or family emergency stopped you from going to class, many colleges let you withdraw from that term after the fact. It can clear the grades and sometimes refund tuition. It can also change your federal aid, so ask financial aid first how it affects you.",
    proof: "A letter from a doctor, counselor or other professional, with dates, and any other papers about what happened.",
    ask: "I stopped attending because of a medical or family emergency. I'd like to request a retroactive medical or hardship withdrawal for that term and a review of the tuition charges. What documents do you need, and how would this affect my financial aid?",
  });
  if (has(items, "late")) out.push({
    key: "latefee", title: "Ask to have late fees removed", upTo: amt(items, "late"), office: "Student accounts (bursar)",
    why: "Schools often waive a late fee once, especially when you were waiting on financial aid.",
    ask: "I'd like to request a one-time waiver of the late fees on my account. My balance was delayed while my financial aid was being processed.",
  });
  if (has(items, "course") || has(items, "parking")) out.push({
    key: "fees", title: "Question course fees and fines", upTo: amt(items, "course") + amt(items, "parking"), office: "Student accounts (bursar)",
    why: "Course and lab fees should match classes you actually took, and fines can often be appealed. Ask for an itemized statement and check every line.",
    ask: "Can I have an itemized statement of my account? I'd like to review the course fees and fines, and appeal any that don't apply to me.",
  });
  // State tuition waivers for the groups she ticked.
  const gs = life.groups || [];
  for (const w of st?.waivers || []) {
    if (!gs.includes(w.group) || w.status === "unfunded") continue;
    out.push({
      key: `waiver-${w.group}-${w.name}`, title: `Ask for the ${w.name}`, upTo: amt(items, "tuition") + amt(items, "fees"), office: "Financial aid office",
      why: `${(w.covers || "Your state waives tuition for students like you").replace(/\.+$/, "")}.${w.limits ? ` Limits: ${w.limits.replace(/\.+$/, "")}.` : ""}${w.status === "capped" ? " Awards are limited each year, so ask now." : ""}`,
      ask: `I believe I qualify for the ${w.name}${w.statute ? ` (${w.statute})` : ""}. Can you apply it to my account, and what proof do you need?`,
      conf: w.conf, link: w.url ? { href: w.url, label: "Where we found this" } : undefined,
    });
  }
  return out;
}

/* 2. Money she may be owed from her state (federal moves come from ../owed/rules). */
export function stateMoney(st: StateRule | null, life: Life): Money[] {
  if (!st) return [];
  const out: Money[] = [];
  const g = st.grant;
  if (g?.name) out.push({
    key: "grant", title: g.name, amount: g.max, timing: g.timing,
    why: g.timing === "open" ? "You may still be able to get this for this school year." : g.timing === "ask" ? "Your school hands this out while money lasts, so ask now." : g.timing === "closed" ? "This year's deadline has passed. File for next year now so you're first in line." : "Your state's main grant for students with financial need.",
    how: [g.deadline ? `Deadline: ${g.deadline}.` : "", g.next ? `Next year: ${g.next}.` : "", g.note || ""].filter(Boolean).join(" ") || "Ask your financial aid office whether it's on your award.",
    url: g.url || st.agency?.url, conf: g.conf,
  });
  for (const m of st.money || []) out.push({ key: `m-${m.name}`, title: m.name, amount: m.amount, why: m.who || "", how: m.how || "Ask your financial aid office.", url: m.url, conf: m.conf });
  if ((life.status === "undoc" || life.status === "daca" || life.status === "tps") && st.alt_app) out.push({
    key: "altapp", title: st.alt_app.name, why: "Your state has its own aid application for students who can't file the FAFSA.", how: "Ask financial aid whether you qualify before you apply.", url: st.alt_app.url, conf: "reported",
  });
  return out;
}

/* 3. The federal moves, reused from What You May Be Owed. */
export function federalMoves(a: Ans): Move[] { return buildMoves(a).filter((m) => m.key !== "school"); }

export const stripTotal = (s: Strip[]) => s.reduce((t, x) => t + (x.upTo || 0), 0);
export { usd, num };

/* 4. The three emails. Addressed to the office email EFF has verified for her college when there is one. */
export type Office = { key: "aid" | "dean" | "bursar"; to: string; email?: string | null };
export type Me = { name: string; sid: string };
export function emailFor(o: Office, school: string, me: Me, bal: number, strips: Strip[], fed: Move[], money: Money[]): { subject: string; body: string } {
  const n = me.name || "[Your name]", id = me.sid || "[Your student ID]";
  const intro = `Hello ${o.to},\n\nMy name is ${n}, and I am a student at ${school || "[your school]"} (student ID ${id}).${bal ? ` I have a balance of about ${usd(bal)} on my account.` : ""} I want to stay enrolled, and I am writing to ask for a review of my account.`;
  const end = `\n\nPlease let me know what documents you need, and please confirm by email. I would also ask that my classes are not dropped while this is reviewed.\n\nThank you,\n${n}\nStudent ID: ${id}`;
  const list = (xs: string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join("\n");
  if (o.key === "aid") {
    const asks = [
      ...fed.filter((m) => m.office === "Financial aid" || m.office === "Both offices").map((m) => m.say || m.title),
      ...money.filter((m) => m.key === "grant").map((m) => `Am I eligible for the ${m.title}, and can it be added to my award?`),
      ...money.filter((m) => m.key.startsWith("m-")).map((m) => `Does the college take part in ${m.title}, and can I be considered for it?`),
      ...strips.filter((s) => s.key.startsWith("waiver-") || s.key === "withdraw").map((s) => s.ask),
    ];
    return { subject: `Request for a financial aid review (ID ${id})`, body: `${intro}\n\nI am asking about the following:\n${list(asks.length ? asks : ["Is there any aid I have not received this year, including state grants, completion grants or emergency funds?"])}${end}` };
  }
  if (o.key === "bursar") {
    const asks = [
      ...strips.filter((s) => ["latefee", "fees", "health", "residency"].includes(s.key) || s.key.startsWith("compact-")).map((s) => s.ask),
      "What is the most I can owe and still register, and will enrolling in a payment plan lift my hold today?",
      "Can you place a temporary hold deferral while financial aid reviews my account?",
    ];
    return { subject: `Request for account review and payment plan (ID ${id})`, body: `${intro}\n\nI am asking about the following:\n${list(asks)}${end}` };
  }
  return { subject: `Asking for help staying enrolled (ID ${id})`, body: `${intro}\n\nI am reaching out to the Dean of Students because I want to stay in school. I am asking:\n${list([
    "Does the college have an emergency grant, completion grant or hardship fund for students with a balance?",
    ...(strips.some((s) => s.key === "withdraw") ? [strips.find((s) => s.key === "withdraw")!.ask] : []),
    "Can someone help me talk with financial aid and student accounts about my options?",
  ])}${end}` };
}
